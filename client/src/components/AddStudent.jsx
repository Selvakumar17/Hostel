import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import Header from "./Header";
import Footer from "./Footer";

axios.defaults.withCredentials = true;

const ADD_STUDENT_MESSAGES = {
  STUDENT_ADDED: "Student registered successfully",
  STUDENT_ALREADY_EXISTS: "Student already exists with this roll number",
  UNAUTHORIZED: "Session expired. Please login again",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function AddStudent() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);

  
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    year: "I",
    dept: "CSE",
    sec: "A",
    email: "",
    rollno: "",
    roomno: "",
    wardenname: "",
    mobile: "",
    password: "",
    parentsmobile: "",
    profileImage: null,
  });

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData({
      ...formData,
      [name]: name === "profileImage" ? files[0] : value,
    });
  };

  
  useEffect(() => {
    const fetchUsername = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/admin/profileDetail",
          { withCredentials: true }
        );

        console.log(res.data.admin.username)
        setUsername(res.data.admin.username);
        setFormData((prev) => ({
          ...prev,
          wardenname: res.data.admin.username,
        }));
      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/adminLogin");
        }
      }
    };
    fetchUsername();
  }, [navigate]);

  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowToast(false);
    setLoading(true);

    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      data.append(key, formData[key]);
    });

    try {
      const response = await axios.post(
        "http://localhost:5000/admin/addstudent",
        data,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      if (response.data.success) {
        setToastMessage(ADD_STUDENT_MESSAGES[response.data.code]);
        setToastType("success");
        setShowToast(true);

        setTimeout(() => navigate("/dashboard"), 1200);
      }
    } catch (err) {
      const code = err.response?.data?.code;
      setToastMessage(
        ADD_STUDENT_MESSAGES[code] || "Failed to add student"
      );
      setToastType("danger");
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />

      <div className="container d-flex justify-content-center align-items-center vh-100 bg-light">
        <div className="card w-100 shadow-lg">
          <div className="card-body">
            <h2 className="text-center text-primary mb-4">Add Student</h2>

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                {[
                  ["name", "Name"],
                  ["email", "Email"],
                  ["rollno", "Roll No"],
                  ["roomno", "Room No"],
                  ["mobile", "Mobile"],
                  ["parentsmobile", "Parent Mobile"],
                  ["password", "Password"],
                ].map(([name, label]) => (
                  <div key={name} className="col-md-6">
                    <label className="form-label">{label}</label>
                    <input
                      type={name === "password" ? "password" : "text"}
                      name={name}
                      className="form-control"
                      onChange={handleChange}
                      required
                    />
                  </div>
                ))}

                <div className="col-md-6">
                  <label className="form-label">Warden</label>
                  <input
                    className="form-control"
                    value={username}
                    readOnly
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Profile Image</label>
                  <input
                    type="file"
                    name="profileImage"
                    className="form-control"
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="text-center mt-4">
                <button
                  className="btn btn-primary px-5"
                  disabled={loading}
                >
                  {loading ? "Adding..." : "Add Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* 🔔 Toast */}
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

export default AddStudent;
