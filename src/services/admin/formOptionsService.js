import api from "../../api/api";

export const getFormOptions = async (centerId) => {
    const response = await api.get("/re-enrollment/form-options", { params: { center_id: centerId } });
    return response.data;
};

export const sendReEnrollmentEmail = async (formData) => {
    const response = await api.post("/re-enrollment/send-email", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};