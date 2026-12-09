import api from "../../api/api";

export const centerService = {
  async getAllCenters() {
    const res = await api.get("/settings/center_settings");
    return res.data;
  },
  
  async createCenter(formData) {
    const res = await api.post("/settings/center_store", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  },

  async updateCenter(formData) {
    const res = await api.post("/settings/center", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  },

  async deleteCenter(id) {
    const res = await api.delete(`/settings/center/${id}/destroy`);
    return res.data;
  },

  async getCenterDetails(id) {
    const res = await api.get("/settings/center/edit", {
      params: { id },
    });
    return res.data;
  },

  async updateCenterLogo(formData) {
    const res = await api.post("/settings/center/logo/update", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  },

  async searchCenterAdmins(centerId, search = "") {
    const res = await api.get("/settings/center-admins/search", {
      params: { center_id: centerId, search },
    });
    return res.data;
  },

  async assignCenterAdmins(centerId, adminIds) {
    const res = await api.post("/settings/center-admins/assign-bulk", {
      center_id: centerId, admin_ids: adminIds,
    });
    return res.data;
  },

  async assignCenterAdmin(centerId, userId) {
    const res = await api.post("/settings/center-admins/assign", {
      center_id: centerId,
      user_id: userId,
    });
    return res.data;
  },

  async createCenterAdmin(data) {
    const res = await api.post("/settings/center-admins/create", data);
    return res.data;
  },

  async removeCenterAdmin(centerId, userId) {
    const res = await api.delete(
      `/settings/center-admins/${centerId}/${userId}`
    );
    return res.data;
  },

  async updateCenterAdmin(centerId, userId, data) {
    const res = await api.put(
      `/settings/center-admins/${centerId}/${userId}`,
      data,
    );
    return res.data;
  },


};