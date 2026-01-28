import React, { useState } from "react";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";

function LeaveExcelDownload() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    if (!fromDate || !toDate) {
      setError("Please select both From Date and To Date");
      return;
    }

    if (toDate < fromDate) {
      setError("To Date cannot be earlier than From Date");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await axios.get(
        "http://localhost:5000/admin/download-total-leaves-excel",
        {
          withCredentials:true,  
          params: { fromDate, toDate },
          responseType: "blob", // ⭐ VERY IMPORTANT
        }
      );

      // Create a download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Total_Accepted_Leaves_${fromDate}_to_${toDate}.xlsx`
      );

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError("Failed to download Excel file");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div className="card shadow p-4">
        <h4 className="text-center mb-4">
          Download Accepted Leave Report
        </h4>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="row">
          <div className="col-md-5 mb-3">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-control"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="col-md-5 mb-3">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-control"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="col-md-2 d-flex align-items-end">
            <button
              className="btn btn-success w-100"
              onClick={handleDownload}
              disabled={loading}
            >
              {loading ? "Generating..." : "Generate"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LeaveExcelDownload;
