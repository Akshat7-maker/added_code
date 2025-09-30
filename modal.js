import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Chip,
  Box,
  Alert,
  Snackbar,
  Stepper,
  Step,
  StepLabel,
  Button,
  IconButton,
  CardMedia,
  Card,
  CardActions,
  CircularProgress,
} from "@mui/material";

// Argon Components
import ArgonBox from "components/ArgonBox";
import ArgonTypography from "components/ArgonTypography";
import ArgonButton from "components/ArgonButton";
import ArgonTextField from "components/ArgonTextField";
import ArgonSelect from "components/ArgonSelect";
import { Delete as DeleteIcon } from "@mui/icons-material";
// Icons
import CloseIcon from "@mui/icons-material/Close";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import CustomButton from "assets/theme/components/Custom/CustomButton";

import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import CancelIcon from "@mui/icons-material/Cancel";
import toast from "react-hot-toast";
import { useGetCategoriesList } from "api/category";
import { useGetSubCategoriesList } from "api/sub_category";
import { useUploadImageToServer } from "api/uploadImage";
import { showSuccessToast } from "utils/CustomToast";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAddProduct } from "api/products";

const ProductModal = ({ open, onClose, onSave, product, isEdit = false }) => {
  const [activeStep, setActiveStep] = useState(0);
  const steps = ["Basic Information", "Inventory & Pricing"];
  const [preview, setPreview] = useState(null);
  const [Uplodedimages, setUplodedImages] = useState([]);

  const baseurl = process.env.REACT_APP_BASE_IMAGE_URL;

  const productSchema = z.object({
  translations: z.array(
    z.object({
      lang: z.string(),
      name: z.string().min(1, "Name is required"),
      description: z.string().min(1, "Description is required"),
    })
  ),
  sku: z.string().min(1, "SKU is required"),
  // brand: z.string().optional(),

  
  category: z
    .string()
    .min(1, "Category is required")
    .refine((val) => val.trim() !== "", { message: "Category is required" }),

  
  subcategory: z
    .string()
    .min(1, "Subcategory is required")
    .refine((val) => val.trim() !== "", { message: "Subcategory is required" }),

  
  status: z
    .enum(["active", "inactive"])
    .or(z.literal("")) // allow "" from select
    .refine((val) => val !== "", { message: "Status is required" }),

  price: z
    .preprocess((val) => (val === "" ? undefined : Number(val)), z.number({
      invalid_type_error: "Price must be a number",
      required_error: "Price is required",
    }).positive("Price must be greater than 0")),

  stockQuantity: z
    .preprocess((val) => (val === "" ? undefined : Number(val)), z.number({
      invalid_type_error: "Stock must be a number",
    }).min(0, "Stock cannot be negative").optional()),

  variants: z.array(
    z.object({
      name: z.string().min(1, "Variant name is required"),
      values: z.string().min(1, "Variant values are required"),
    })
  ),

  images: z.array(z.string()).optional(),
});


  const defaultValues = {
    translations: [
      { lang: "en", name: "", description: "" },
      { lang: "es", name: "", description: "" },
      { lang: "fr", name: "", description: "" },
    ],
    sku: "",
    // brand: "",
    category: "",
    subcategory: "",
    status: "",
    price: "",
    stockQuantity: "",
    variants: [],
    images: [],
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    trigger,
    reset
  } = useForm({ 
    defaultValues,
    resolver: zodResolver(productSchema),
  });

  const onSubmit = async (data) => {
    console.log("Form submitted:", data);
    // onSave(data);
    let variants = data.variants.map((variant) => ({
      name: variant.name,
      values: variant.values.split(",").map((value) => value.trim()).filter((value) => value !== ""),
    }))
    const translationsMap = {};

    data.translations.forEach((translation) => {
      translationsMap[translation.lang] = {
        name: translation.name,
        description: translation.description,
      };
    })
    const payload = {
      ...data,
      images: Uplodedimages,
      variants,
      translations: translationsMap
    }

    console.log("payload", payload);

    try {
      const res = await addProduct({ productData: payload });
      console.log(res);
      showSuccessToast("Product added successfully");
      // reset form
      reset();
      onClose();
    } catch (error) {
      console.log(error);
      toast.error("Error adding product");
    }
  };

  // Field array for translations
  const { fields: translationFields } = useFieldArray({
    control,
    name: "translations",
  });

  // Field array for variants
  const {
    fields: variantFields,
    append: appendVariant,
    remove: removeVariant,
  } = useFieldArray({
    control,
    name: "variants",
  });

  //   get categories
  const { data: categoriesList, isLoading, isError } = useGetCategoriesList();

  // get subcategories
  const { data: subcategories } = useGetSubCategoriesList({});

  // add product
  const { mutateAsync: addProduct, isPending: isAdding } = useAddProduct();

  // upload image
  const { mutateAsync: uploadImage, isPending: isUploading } = useUploadImageToServer();

  const handleNext = async () => {
    let fieldsToValidate = [];

    if (activeStep === 0) {
       translationFields.forEach((_, index) => {
          fieldsToValidate.push(`translations.${index}.name`);
          fieldsToValidate.push(`translations.${index}.description`);
        });

         fieldsToValidate.push("sku", "category", "subcategory", "status");

    } else if (activeStep === 1) {
      fieldsToValidate = ["price", "stockQuantity"];
    }

    const isValid = await trigger(fieldsToValidate);

    if (isValid) {
      setActiveStep((prevStep) => prevStep + 1);
    }

    
  };

  const handleImageUpload = (event) => {
    console.log("event", event);
    const file = event.target.files[0];
    const url = URL.createObjectURL(file);
    setPreview({ file, url });

    //  show preview image
  };


  const handleUploadToServer = async (image) => {
    console.log("image", { image });
    try {
      const res = await uploadImage({ image, path: "products" });
      console.log(res);
      setUplodedImages((prevImages) => [...prevImages, res.path]);
      showSuccessToast("Image uploaded successfully");
      setPreview(null);
      document.getElementById("upload-images").value = null;
    } catch (error) {
      console.log(error);
      toast.error("Error uploading image");
    }
  };

  const handleCancel = () => {
    setPreview(null);
  };

  const handleRemoveImage = (index) => {
    const updatedImages = [...Uplodedimages];
    updatedImages.splice(index, 1);
    setUplodedImages(updatedImages);
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            {/* === Fieldset for Names === */}
            <Grid item xs={12}>
              <fieldset style={{ border: "1px solid #ddd", padding: "16px", borderRadius: "8px" }}>
                <legend style={{ fontWeight: "bold" }}>Product Names</legend>
                <Grid container spacing={2}>
                  {translationFields.map((field, index) => (
                    <Grid item xs={12} md={6} key={field.id}>
                      <Controller
                        name={`translations.${index}.name`}
                        control={control}
                        // rules={{ required: "Name is required" }}
                        render={({ field }) => (
                          <ArgonTextField
                            {...field}
                            fullWidth
                            label={`Name (${translationFields[index].lang.toUpperCase()})`}
                            error={!!errors.translations?.[index]?.name}
                            helperText={errors.translations?.[index]?.name?.message}
                            required
                          />
                        )}
                      />
                    </Grid>
                  ))}
                </Grid>
              </fieldset>
            </Grid>

            {/* === Fieldset for Descriptions === */}
            <Grid item xs={12}>
              <fieldset style={{ border: "1px solid #ddd", padding: "16px", borderRadius: "8px" }}>
                <legend style={{ fontWeight: "bold" }}>Product Descriptions</legend>
                <Grid container spacing={2}>
                  {translationFields.map((field, index) => (
                    <Grid item xs={12} key={field.id}>
                      <Controller
                        name={`translations.${index}.description`}
                        control={control}
                        // rules={{ required: "Description is required" }}
                        render={({ field }) => (
                          <ArgonTextField
                            {...field}
                            fullWidth
                            label={`Description (${translationFields[index].lang.toUpperCase()})`}
                            multiline
                            rows={3}
                            error={!!errors.translations?.[index]?.description}
                            helperText={errors.translations?.[index]?.description?.message}
                            required
                          />
                        )}
                      />
                    </Grid>
                  ))}
                </Grid>
              </fieldset>
            </Grid>

            {/* === Product Details === */}
            <Grid item xs={12} md={6}>
              <Controller
                name="sku"
                control={control}
                // rules={{ required: "SKU is required" }}
                render={({ field }) => (
                  <ArgonTextField
                    {...field}
                    fullWidth
                    label="SKU"
                    error={!!errors.sku}
                    helperText={errors.sku?.message}
                    required
                  />
                )}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Controller
                name="category"
                control={control}
                // rules={{ required: "Category is required" }}
                render={({ field }) => (
                  <ArgonSelect
                    {...field}
                    label="Category"
                    options={
                      categoriesList?.data
                        ? categoriesList?.data.map((cat) => {
                            return {
                              value: cat?._id,
                              label: cat?.translations?.en?.name || cat?.name,
                            };
                          })
                        : []
                    }
                    placeholder="Select Category"
                    error={!!errors.category}
                    helperText={errors.category?.message}
                    required
                  />
                )}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Controller
                name="subcategory"
                control={control}
                // rules={{ required: "Subcategory is required" }}
                render={({ field }) => (
                  <ArgonSelect
                    {...field}
                    label="Subcategory"
                    options={
                      subcategories?.data
                        ? subcategories?.data.map((subcat) => {
                            return {
                              value: subcat?._id,
                              label: subcat?.translations?.en?.name || subcat?.name,
                            };
                          })
                        : []
                    }
                    placeholder="Select Subcategory"
                    error={!!errors.subcategory}
                    helperText={errors.subcategory?.message}
                    required
                  />
                )}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Controller
                name="status"
                control={control}
                // rules={{ required: "Status is required" }}
                render={({ field }) => (
                  <ArgonSelect
                    {...field}
                    label="Status"
                    options={[
                      { value: "active", label: "Active" },
                      { value: "inactive", label: "Inactive" },
                    ]}
                    placeholder="Select Status"
                    error={!!errors.status}
                    helperText={errors.status?.message}
                    required
                  />
                )}
              />
            </Grid>

            {/* === Variants Section === */}
            <Grid item xs={12}>
              <fieldset style={{ border: "1px solid #ddd", padding: "16px", borderRadius: "8px" }}>
                <legend style={{ fontWeight: "bold" }}>Product Variants</legend>

                {variantFields.map((field, index) => (
                  <Box key={field.id} sx={{ mb: 2, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={12} md={5}>
                        <Controller
                          name={`variants.${index}.name`}
                          control={control}
                          // rules={{ required: "Variant name is required" }}
                          render={({ field }) => (
                            <ArgonTextField
                              {...field}
                              fullWidth
                              label="Variant Name"
                              placeholder="e.g., Color, Size, Storage"
                              error={!!errors.variants?.[index]?.name}
                              helperText={errors.variants?.[index]?.name?.message}
                            />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Controller
                          name={`variants.${index}.values`}
                          control={control}
                          // rules={{ required: "Variant values are required" }}
                          render={({ field }) => (
                            <ArgonTextField
                              {...field}
                              fullWidth
                              label="Values (comma-separated)"
                              placeholder="e.g., Red, Blue, Green"
                              error={!!errors.variants?.[index]?.values}
                              helperText={errors.variants?.[index]?.values?.message}
                            />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={1}>
                        <IconButton
                          color="error"
                          onClick={() => removeVariant(index)}
                          aria-label="delete variant"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Grid>
                    </Grid>
                  </Box>
                ))}

                <Button
                  variant="outlined"
                  color="success"
                  startIcon={<AddIcon />}
                  onClick={() => appendVariant({ name: "", values: "" })}
                  sx={{ mt: 1 }}
                >
                  Add Variant
                </Button>
              </fieldset>
            </Grid>
          </Grid>
        );

      case 1:
        return (
          <Grid container spacing={3}>
            {/* Price */}
            <Grid item xs={12} md={6}>
              <Controller
                name="price"
                control={control}
                // rules={{ required: "Price is required" }}
                render={({ field, fieldState }) => (
                  <ArgonTextField
                    {...field}
                    fullWidth
                    label="Price"
                    type="number"
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                    InputProps={{
                      startAdornment: (
                        <ArgonTypography variant="body2" sx={{ mr: 1 }}>
                          $
                        </ArgonTypography>
                      ),
                    }}
                  />
                )}
              />
            </Grid>

            {/* Stock Quantity */}
            <Grid item xs={12} md={6}>
              <Controller
                name="stockQuantity"
                control={control}
                render={({ field }) => (
                  <ArgonTextField {...field} fullWidth label="Stock Quantity" type="number" />
                )}
              />
            </Grid>

            {/* button to add images */}
            <Grid item xs={12} md={12}>
              <input
                type="file"
                accept="image/*"
                hidden
                id="upload-images"
                onChange={handleImageUpload}
              />
              <CustomButton
                variant="outlined"
                color="success"
                startIcon={<AddIcon />}
                // onClick={handleOpenImageModal}
                onClick={() => document.getElementById("upload-images").click()}
                sx={{ mt: 1 }}
              >
                Add Images
              </CustomButton>
            </Grid>

            {/* Preview card */}
            {preview && (
              <Card sx={{ width: 150, mt: 2, borderRadius: 2, boxShadow: 3 }}>
                <CardMedia
                  component="img"
                  height="120"
                  image={preview.url}
                  alt="preview"
                  sx={{ objectFit: "cover" }}
                />
                <CardActions sx={{ justifyContent: "center" }}>
                  <IconButton
                    color="primary"
                    onClick={() => {
                      // Call API to upload
                      // console.log("Upload file:", preview.file);
                      handleUploadToServer(preview.file);
                    }}
                  >
                    {isUploading ? <CircularProgress size={24} /> : <CloudUploadIcon />}
                  </IconButton>
                  <IconButton color="error" onClick={() => handleCancel()}>
                    <CancelIcon />
                  </IconButton>
                </CardActions>
              </Card>
            )}

            <Grid container spacing={2} sx={{ mt: 2 }}>
              {Uplodedimages.map((img, index) => (
                <Grid item key={index}>
                  <Card sx={{ width: 150, borderRadius: 2, boxShadow: 3 }}>
                    <CardMedia
                      component="img"
                      height="120"
                      image={`${baseurl}/${img}`} // your server URL or base64
                      alt={`uploaded-${index}`}
                      sx={{ objectFit: "cover" }}
                    />
                    <CardActions sx={{ justifyContent: "center" }}>
                      <IconButton color="error" onClick={() => handleRemoveImage(index)}>
                        <CancelIcon />
                      </IconButton>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Grid>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { minHeight: "600px" },
      }}
    >
      <DialogTitle>
        <ArgonBox display="flex" alignItems="center" justifyContent="space-between">
          <ArgonBox display="flex" alignItems="center">
            {isEdit ? <EditIcon sx={{ mr: 1 }} /> : <AddIcon sx={{ mr: 1 }} />}
            <ArgonTypography variant="h5" fontWeight="medium">
              {isEdit ? "Edit Product" : "Add New Product"}
            </ArgonTypography>
          </ArgonBox>
          <ArgonButton iconOnly variant="text" color="inherit" onClick={onClose}>
            <CloseIcon htmlColor="black" fontSize="large" />
          </ArgonButton>
        </ArgonBox>
      </DialogTitle>

      <DialogContent>
        <ArgonBox mb={3}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
          {renderStepContent(activeStep)}
        </ArgonBox>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <ArgonButton variant="outlined" color="secondary" onClick={onClose}>
          Cancel
        </ArgonButton>

        {activeStep > 0 && (
          <ArgonButton
            variant="outlined"
            color="primary"
            onClick={() => setActiveStep((prev) => prev - 1)}
            disabled={isAdding || isUploading}
          >
            Back
          </ArgonButton>
        )}

        {activeStep < steps.length - 1 ? (
          <ArgonButton
            variant="contained"
            color="primary"
            // onClick={() => setActiveStep((prev) => prev + 1)}
            onClick={handleNext}
          >
            Next
          </ArgonButton>
        ) : (
          <ArgonButton
            variant="contained"
            color="success"
            startIcon={<SaveIcon />}
            onClick={handleSubmit(onSubmit)}
            disabled={isAdding || isUploading}
          >
            {/* {isSubmitting ? "Saving..." : isEdit ? "Update Product" : "Create Product"} */}
            {isAdding ? "Adding..." : isEdit ? "Update Product" : "Create Product"}
          </ArgonButton>
        )}
      </DialogActions>
    </Dialog>
  );
};

ProductModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  product: PropTypes.object,
  isEdit: PropTypes.bool,
};

export default ProductModal;
