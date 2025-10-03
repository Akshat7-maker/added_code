import { useState, useRef } from "react";

const AutoInput = () => {
  const [values, setValues] = useState({
    1: "",
    2: "",
    3: "",
    4: "",
    5: "",
    6: "",
  });


  
  const inputRefs = useRef([]);

  const handleChange = (e, item) => {
    let value = e.target.value;
    
    // only allow single digit 0-9
    if (!/^[0-9]?$/.test(value)) return;
    
    setValues({
      ...values,
      [item]: value,
    });
    
    // move to next input if digit entered
    if (value && item < 6) {
      inputRefs.current[item + 1]?.focus();
    }
  };

  const handleKeyDown = (e, item) => {
    // Move to previous input on backspace if current input is empty
    if (e.key === "Backspace" && !values[item] && item > 1) {
      inputRefs.current[item - 1]?.focus();
    }
  };

  const handleSubmit = () => {
    let otp = "";
    for (let i = 1; i <= 6; i++) {
      otp += values[i];
    }
    if(otp.length !== 6) alert("Invalid OTP")
    console.log(otp);
  };

  return (
    <div style={{ display: "flex", gap: "10px", padding: "20px" }}>
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <input
          key={item}
          ref={(el) => (inputRefs.current[item] = el)}
          value={values[item]}
          type="text"
          inputMode="numeric"
          maxLength={1}
          placeholder={item}
          onChange={(e) => handleChange(e, item)}
          onKeyDown={(e) => handleKeyDown(e, item)}
          style={{
            width: "50px",
            height: "50px",
            textAlign: "center",
            fontSize: "24px",
            border: "2px solid #ddd",
            borderRadius: "8px",
            outline: "none",
          }}
          onFocus={(e) => e.target.style.borderColor = "#4CAF50"}
          onBlur={(e) => e.target.style.borderColor = "#ddd"}
        />
      ))}

      <button type="submit" onClick={handleSubmit}>
        submit
      </button>
    </div>
  );
};

export default AutoInput;