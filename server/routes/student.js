const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const auth = require('../auth/auth2');
const pool = require('../config/db');

function convertRailwayTimeToNormal(railwayTime) {
    let [hours, minutes] = railwayTime.split(":").map(Number);
    
    const suffix = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12; 
    hours = hours ? hours : 12; 

    return `${hours}:${minutes < 10 ? '0' + minutes : minutes} ${suffix}`;
}


router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const [existUser] = await pool.execute(
      "SELECT * FROM Student WHERE email=?",
      [email]
    );

    
    if (existUser.length === 0) {
      return res.status(401).json({
        success: false,
        code: "INVALID_CREDENTIALS"
      });
    }

    const user = existUser[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        code: "INVALID_CREDENTIALS"
      });
    }

    const token = jwt.sign(
      { studentid: user.id, username: user.name },
        process.env.JWT_STUDENT,
      {
        algorithm: "HS256",
        expiresIn: "2h"
      }
    );

    res.cookie("studentToken", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false, 
      maxAge: 2 * 60 * 60 * 1000
    });

    
    res.status(200).json({
      success: true,
      code: "LOGIN_SUCCESS"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


router.post('/logout', (req, res) => {
  try {
    
    res.clearCookie('studentToken', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, 
    });

    
    res.status(200).json({
      success: true,
      code: "LOGOUT_SUCCESS"
    });

  } catch (err) {
    console.error('Logout error:', err.message);

    
    res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


router.get("/studprofile", auth, async (req, res) => {
  try {
    
    if (!req.user || !req.user.studentid) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    const studentId = req.user.studentid;

    
    const [studentRows] = await pool.execute(
      `SELECT 
        id, name, year, profileImage, dept, sec, email, mobile, parentsmobile, 
        rollno, roomno, wardenname, monthlyLeave, takenPerMonth, created_at 
      FROM Student 
      WHERE id = ?`,
      [studentId]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "STUDENT_NOT_FOUND"
      });
    }

    const student = studentRows[0];

    
    res.status(200).json({
      success: true,
      code: "PROFILE_FETCHED",
      student
    });

  } catch (err) {
    console.error("Error fetching student profile:", err.message);
    res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});




router.post('/addLeave', auth, async (req, res) => {
  try {
    const { leavetype, from, to, description, days, start, end } = req.body;

    // Check authentication
    if (!req.user || !req.user.studentid) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    const studId = req.user.studentid;

    // Convert times
    const startTimeFormatted = convertRailwayTimeToNormal(start);
    const endTimeFormatted = convertRailwayTimeToNormal(end);

    // Insert leave into DB
    const sql = `
      INSERT INTO LeaveTable 
      (studId, leavetype, start_date, end_date, start_time, end_time, days, status, appliedDate, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', NOW(), ?)
    `;

    await pool.execute(sql, [
      studId, leavetype, from, to, startTimeFormatted, endTimeFormatted, days, description
    ]);

    // Success response
    res.status(201).json({
      success: true,
      code: "LEAVE_APPLIED"
    });

  } catch (error) {
    console.error("Error adding leave:", error);

    res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


router.get("/studLeaves/:id", auth, async (req, res) => {
  try {
    const loggedStudentId = req.user?.studentid;   
    const { id } = req.params;                     

    // Check login
    if (!loggedStudentId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED",
        message: "Unauthorized access. Please log in again.",
      });
    }

    // Check if accessing own leaves
    if (parseInt(id) !== parseInt(loggedStudentId)) {
      return res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "You are not allowed to view other student's leave details.",
      });
    }

    // Validate ID
    if (!id || isNaN(id)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_ID",
        message: "Invalid student ID.",
      });
    }

    // Fetch student details
    const [studentRows] = await pool.execute(
      `SELECT id, name, year, profileImage, dept, sec, email, mobile,
              parentsmobile, rollno, roomno, wardenname, monthlyLeave,
              takenPerMonth, created_at
       FROM Student
       WHERE id = ?`,
      [id]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: "Student profile not found.",
      });
    }

    // Fetch leaves (most recent first)
    const [leaveRows] = await pool.execute(
      `SELECT *
       FROM Leavetable
       WHERE studId = ?
       ORDER BY appliedDate DESC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      code: "LEAVES_FETCHED",
      message: "Student leave details fetched successfully.",
      studentDetail: studentRows[0],
      leaves: leaveRows,
    });

  } catch (error) {
    console.error("Error fetching student leave details:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR",
      message: "Internal Server Error. Please try again later.",
    });
  }
});




router.get("/profileDetail", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminId; 
    if (!adminId) {
      return res.status(401).json({
        message: "Unauthorized access. Please log in again.",
      });
    }

  
    const [rows] = await pool.execute(
      "SELECT id, username, profileImage FROM admin WHERE id = ? LIMIT 1",
      [adminId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Admin profile not found.",
      });
    }

    
    return res.status(200).json({
      message: "Profile details fetched successfully.",
      detail: rows[0],
    });
  } catch (error) {
    console.error("Error fetching profile details:", error); 
    return res.status(500).json({
      message: "Internal Server Error. Please try again later.",
    });
  }
});

router.get("/studProfile/:id", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminId; 
    if (!adminId) {
      return res.status(401).json({
        message: "Unauthorized access. Please log in again.",
      });
    }
     const studentId = req.params;
  
    const [rows] = await pool.execute(
      "SELECT id,name,year,profileImage,dept,sec,email,mobile,parentsmobile,rollno,roomno,wardenname,monthlyLeave,takenPerMonth,created_at FROM Student WHERE id = ?",

      [studentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Student profile not found.",
      });
    }

    
    return res.status(200).json({
      message: "Profile details fetched successfully.",
      detail: rows[0],
    });
  } catch (error) {
    console.error("Error fetching profile details:", error); 
    return res.status(500).json({
      message: "Internal Server Error. Please try again later.",
    });
  }
});











module.exports=router;