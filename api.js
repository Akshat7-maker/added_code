// upload image 
import { useMutation } from "@tanstack/react-query";
import callApi from "api/axiosConfig";

const useUploadImageToServer = () => {

    const uploadImage = async ({ image, path, type = 'file' }) => {
        console.log("in useUploadImageToServer", { image, path, type });

        const formData = new FormData();
        formData.append('path', path);
        
        if (type === 'file') {
            formData.append('file', image);
        }else {
            formData.append('imageUrl', image);
        }

        console.log("formData", formData);

        const res = await callApi(
            'upload-image',
            'POST',
            formData,
            {},
            true,
            true
        )

        return res;
    }

    return useMutation({
        mutationFn: uploadImage,
    })
    
}

export { useUploadImageToServer };


// products.js

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import callApi from "api/axiosConfig";

const useGetProductsList = () => {

    const getProductsList = async () => {

        const res = await callApi(
            "listproduct",
            "get",
            {},
            {},
            true

        )

        return res;

    }

    return useQuery({
        queryKey: ["products"],
        queryFn: getProductsList,
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        // initialData: [],
        onError: (error) => console.log("Get products error:", error),
    });
}

const useAddProduct = () => {

    const addProduct = async ({ productData }) => {

        const res = await callApi(
            "addproduct",
            "post",
            productData,
            {},
            true

        )

        return res;

    }

    return useMutation({
        mutationFn: addProduct,
    })
}


const useViewProduct = () => {

    const viewProduct = async ({ product_id }) => {

        const res = await callApi(
            `viewproduct/${product_id}`,
            "get",
            {},
            {},
            true

        )

        return res;

    }

    return useQuery({
        queryKey: ["product", { productId }],
        queryFn: () => viewProduct({ productId }),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        // initialData: [],
        onError: (error) => console.log("Get product error:", error),    
    });
}

const useUpdateProductStatus = () => {

    const updateProductStatus = async ({ product_id, status }) => {

        const res = await callApi(
            `product-status/${product_id}`,
            "post",
            {
                isActive: status
            },
            {},
            true

        )

        return res;

    }

    return useMutation({
        mutationFn: updateProductStatus,
    })

}

    

export {
    useGetProductsList,
    useAddProduct,
    useViewProduct,
    useUpdateProductStatus

}