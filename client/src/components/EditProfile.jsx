import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";

axios.defaults.withCredentials = true;

const EDIT_PROFILE_MESSAGES = {
  STUDENT_UPDATED: "Student details updated successfully",
  STUDENT_NOT_FOUND: "Student not found",
  UNAUTHORIZED: "Session expired. Please login again",
  ADMIN_NOT_FOUND: "You are not authorized",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function EditProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    year: "",
    dept: "",
    sec: "",
    email: "",
    rollno: "",
    roomno: "",
    wardenname: "",
    mobile: "",
    parentsmobile: ""
  });

  const [profileImage, setProfileImage] = useState(null);

  // 🔔 Toast state (SAME pattern)
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  // 🔹 Fetch student profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/admin/studProfile/${id}`
        );

        if (!res.data.success) {
          setToastMessage(
            EDIT_PROFILE_MESSAGES[res.data.code] ||
            EDIT_PROFILE_MESSAGES.SERVER_ERROR
          );
          setToastType("danger");
          setShowToast(true);
          return;
        }

        setFormData(res.data.student);

      } catch (err) {
        const code = err.response?.data?.code;
        setToastMessage(
          EDIT_PROFILE_MESSAGES[code] ||
          EDIT_PROFILE_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);

        if (err.response?.status === 401) {
          setTimeout(() => navigate("/adminLogin"), 1200);
        }
      }
    };

    fetchProfile();
  }, [id, navigate]);

  // 🔹 Handle input
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    setProfileImage(e.target.files[0]);
  };

  // 🔹 Submit update
  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    Object.keys(formData).forEach((key) =>
      data.append(key, formData[key])
    );
    if (profileImage) data.append("profileImage", profileImage);

    try {
      const res = await axios.put(
        `http://localhost:5000/admin/EditProfile/${id}`,
        data,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      if (!res.data.success) {
        setToastMessage(
          EDIT_PROFILE_MESSAGES[res.data.code] ||
          EDIT_PROFILE_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        return;
      }

      // ✅ Success
      setToastMessage(EDIT_PROFILE_MESSAGES[res.data.code]);
      setToastType("success");
      setShowToast(true);

      setTimeout(() => navigate("/allStudents"), 1200);

    } catch (err) {
      const code = err.response?.data?.code;
      setToastMessage(
        EDIT_PROFILE_MESSAGES[code] ||
        EDIT_PROFILE_MESSAGES.SERVER_ERROR
      );
      setToastType("danger");
      setShowToast(true);
    }
  };

  return (
    <>
      <Header />

      <div className="container d-flex justify-content-center align-items-center vh-100 bg-light">
        <div className="card w-100 shadow-lg">
          <div className="card-body">
            <h1 className="text-center mb-4 text-primary">
              Edit Student Profile
            </h1>

            <form onSubmit={handleSubmit} encType="multipart/form-data">
              <div className="row g-3">

                <div className="col-md-6">
                  <label className="form-label">Name</label>
                  <input
                    name="name"
                    className="form-control"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Year</label>
                  <select
                    name="year"
                    className="form-select"
                    value={formData.year}
                    onChange={handleChange}
                    required
                  >
                    <option value="I">I</option>
                    <option value="II">II</option>
                    <option value="III">III</option>
                    <option value="IV">IV</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Department</label>
                  <input
                    name="dept"
                    className="form-control"
                    value={formData.dept}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Room No</label>
                  <input
                    name="roomno"
                    className="form-control"
                    value={formData.roomno}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Profile Image</label>
                  <input
                    type="file"
                    className="form-control"
                    onChange={handleImageChange}
                  />
                </div>

              </div>

              <div className="text-center mt-4">
                <button className="btn btn-primary px-5">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* 🔔 Toast (EXACT SAME AS AllStudents) */}
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
        <div
          className={`toast text-white bg-${toastType} ${
            showToast ? "show" : "hide"
          }`}
        >
          <div className="d-flex">
            <div className="toast-body">{toastMessage}</div>
            <button
              className="btn-close btn-close-white me-2 m-auto"
              onClick={() => setShowToast(false)}
            />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default EditProfile;
