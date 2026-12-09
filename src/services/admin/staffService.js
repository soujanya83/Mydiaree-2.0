import api from "../../api/api";

export const staffService = {
  async getStaffSettings({
    center_id,
    search = "",
    page = 1,
    per_page = 10,
    roomid,
    status,
    user_type = "Staff",
  }) {
    const params = { center_id, search, page, per_page };

    if (roomid) params.roomid = roomid;
    if (status) params.status = status;
    if (user_type) params.user_type = user_type;

    const res = await api.get("/settings/staff_settings", { params });
    return res.data;
  },

  async transferStaff(payload) {
    const response = await api.post("/settings/staff/transfer", payload);
    return response.data;
  },

  async promoteToCenterAdmin({ center_id, user_id }) {
    const res = await api.post("/settings/staff/promote-center-admin", {
      center_id,
      user_id,
    });
    return res.data;
  },

  async createStaff(formData) {
    const res = await api.post("/settings/staff/store", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  async updateStaff(formData) {
    const res = await api.post("/settings/staff/update", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  async updateWifiAccess(formData) {
    const res = await api.post("/settings/staff/wifi-access", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  async deleteStaff(id) {
    const res = await api.delete(`/settings/staff/destroy/${id}`);
    return res.data;
  },

  async updateStaffStatus(id) {
    const res = await api.post(`/settings/staff/status/${id}`);
    return res.data;
  },
};