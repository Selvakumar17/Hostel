const express = require('express');
const router = express.Router();
const multer = require('multer');
const pool = require('../config/db');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const auth = require('../auth/auth');
const nodemailer = require('nodemailer');
const ExcelJS = require('exceljs');



const storage = multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,'uploads/');
    },
    filename:(req,file,cb)=>{
        cb(null,Date.now()+path.extname(file.originalname));
    }
})

const upload = multer({storage:storage});


router.post("/Register",upload.single("profileImage"),async (req, res) => {
    const { email, username, password } = req.body;
    const profileImage = req.file ? req.file.filename : null;

    try {
      // 🔍 Check email
      const [existUserByEmail] = await pool.execute(
        "SELECT id FROM Admin WHERE email = ?",
        [email]
      );

      if (existUserByEmail.length > 0) {
        return res.status(409).json({
          success: false,
          code: "EMAIL_EXISTS"
        });
      }

      // 🔍 Check username
      const [existUserByUserName] = await pool.execute(
        "SELECT id FROM Admin WHERE username = ?",
        [username]
      );

      if (existUserByUserName.length > 0) {
        return res.status(409).json({
          success: false,
          code: "USERNAME_EXISTS"
        });
      }

      // 🔐 Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // 💾 Insert admin
      await pool.execute(
        `INSERT INTO Admin (username, password, email, profileImage)
         VALUES (?, ?, ?, ?)`,
        [username, hashedPassword, email, profileImage]
      );

      // ✅ Success
      return res.status(201).json({
        success: true,
        code: "REGISTER_SUCCESS"
      });

    } catch (err) {
      console.error("Register error:", err);
      return res.status(500).json({
        success: false,
        code: "SERVER_ERROR"
      });
    }
  }
);


router.post('/Login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const [userExist] = await pool.execute(
      'SELECT * FROM Admin WHERE email = ?',
      [email]
    );

    // ❌ Email not found
    if (userExist.length === 0) {
      return res.status(401).json({
        success: false,
        code: "INVALID_CREDENTIALS"
      });
    }

    const user = userExist[0];

    // ❌ Password mismatch
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        code: "INVALID_CREDENTIALS"
      });
    }

    // ✅ Generate token
    const token = jwt.sign(
      { adminid: user.id, username: user.username },
      process.env.JWT_ADMIN,
      {
        algorithm: "HS256",
        expiresIn: "2h"
      }
    );

    // ✅ Set cookie
    res.cookie("adminToken", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false, // true in production
      maxAge: 2 * 60 * 60 * 1000
    });

    // ✅ Success response
    return res.status(200).json({
      success: true,
      code: "LOGIN_SUCCESS"
    });

  } catch (err) {
    console.error("Admin login error:", err);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


router.post("/logout", auth, async (req, res) => {
  try {
    // ❌ Not logged in / token missing
    if (!req.user) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🧹 Clear admin token cookie
    res.clearCookie("adminToken", {
      httpOnly: true,
      sameSite: "lax",
      secure: false // true in production (HTTPS)
    });

    // ✅ Logout success
    return res.status(200).json({
      success: true,
      code: "LOGOUT_SUCCESS"
    });

  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});




router.post("/addstudent",auth,upload.single("profileImage"),async (req, res) => {
    const {
      name,
      year,
      dept,
      sec,
      email,
      mobile,
      rollno,
      roomno,
      wardenname,
      password,
      parentsmobile,
    } = req.body;

    const profileImage = req.file ? req.file.filename : null;

    try {
      // 🔍 Check existing student by roll number
      const [existUser] = await pool.execute(
        "SELECT * FROM Student WHERE rollno=?",
        [rollno]
      );

      if (existUser.length > 0) {
        return res.status(400).json({
          success: false,
          code: "STUDENT_ALREADY_EXISTS",
        });
      }

      // 🔐 Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // ➕ Insert student
      await pool.execute(
        `INSERT INTO Student 
        (name, year, profileImage, dept, sec, email, mobile, rollno, roomno, wardenname, password, parentsmobile)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          year,
          profileImage,
          dept,
          sec,
          email,
          mobile,
          rollno,
          roomno,
          wardenname,
          hashedPassword,
          parentsmobile,
        ]
      );

      // ✅ Success response
      res.status(201).json({
        success: true,
        code: "STUDENT_ADDED",
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({
        success: false,
        code: "SERVER_ERROR",
      });
    }
  }
);



router.get("/allstudents", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminid;

    // ❌ Not logged in / token missing
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Check admin existence
    const [adminRows] = await pool.execute(
      "SELECT username FROM Admin WHERE id = ?",
      [adminId]
    );

    if (adminRows.length === 0) {
      return res.status(403).json({
        success: false,
        code: "ADMIN_NOT_FOUND"
      });
    }

    // 📄 Fetch students under this admin
    const [students] = await pool.execute(
      "SELECT * FROM Student WHERE wardenname = ?",
      [adminRows[0].username]
    );

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "ALL_STUDENTS_FETCHED",
      students
    });

  } catch (error) {
    console.error("Error fetching students:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


//Not used
router.get("/profile/:id", auth, async (req, res) => {
  const { id } = req.params;

  try {
    const adminId = req.user?.adminid;

    // ❌ Not logged in / token missing
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Check admin existence
    const [adminRows] = await pool.execute(
      "SELECT id FROM Admin WHERE id = ?",
      [adminId]
    );

    if (adminRows.length === 0) {
      return res.status(403).json({
        success: false,
        code: "ADMIN_NOT_FOUND"
      });
    }

    // 🔍 Fetch student
    const [studentRows] = await pool.execute(
      "SELECT * FROM Student WHERE id = ?",
      [id]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "STUDENT_NOT_FOUND"
      });
    }

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "STUDENT_PROFILE_FETCHED",
      student: studentRows[0]
    });

  } catch (error) {
    console.error("Error fetching student profile:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});




router.put("/EditProfile/:id",auth,upload.single("profileImage"),async (req, res) => {
    const { id } = req.params;
    const {
      name,
      year,
      dept,
      sec,
      email,
      rollno,
      roomno,
      wardenname,
      parentsmobile
    } = req.body;

    const profileImage = req.file ? req.file.filename : null;

    try {
      const adminId = req.user?.adminid;

      
      if (!adminId) {
        return res.status(401).json({
          success: false,
          code: "UNAUTHORIZED"
        });
      }

      // 🔍 Check admin existence
      const [adminRows] = await pool.execute(
        "SELECT id FROM Admin WHERE id = ?",
        [adminId]
      );

      if (adminRows.length === 0) {
        return res.status(403).json({
          success: false,
          code: "ADMIN_NOT_FOUND"
        });
      }

      // 📝 Update student
      const [result] = await pool.execute(
        `
        UPDATE Student
        SET name = ?, year = ?, dept = ?, sec = ?, email = ?,
            rollno = ?, roomno = ?, wardenname = ?, parentsmobile = ?,
            profileImage = ?
        WHERE id = ?
        `,
        [
          name,
          year,
          dept,
          sec,
          email,
          rollno,
          roomno,
          wardenname,
          parentsmobile,
          profileImage,
          id
        ]
      );

      // ❌ Student not found
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          code: "STUDENT_NOT_FOUND"
        });
      }

      // 🔄 Fetch updated student
      const [rows] = await pool.execute(
        "SELECT * FROM Student WHERE id = ?",
        [id]
      );

      // ✅ Success
      return res.status(200).json({
        success: true,
        code: "STUDENT_UPDATED",
        student: rows[0]
      });

    } catch (error) {
      console.error("Error updating student:", error);
      return res.status(500).json({
        success: false,
        code: "SERVER_ERROR"
      });
    }
  }
);



router.get("/profileDetail", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminid;

    // ❌ Not logged in / token missing
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Fetch admin profile
    const [rows] = await pool.execute(
      "SELECT id, username, profileImage FROM Admin WHERE id = ? LIMIT 1",
      [adminId]
    );

    // ❌ Admin not found
    if (rows.length === 0) {
      return res.status(403).json({
        success: false,
        code: "ADMIN_NOT_FOUND"
      });
    }

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "PROFILE_FETCHED",
      admin: rows[0]
    });

  } catch (error) {
    console.error("Error fetching admin profile:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});



router.get("/studProfile/:id", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminid;

    // ❌ Not logged in
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    const studentId = Number(req.params.id);

    // ❌ Invalid student ID
    if (!studentId) {
      return res.status(400).json({
        success: false,
        code: "INVALID_STUDENT_ID"
      });
    }

    // 🔍 Fetch student
    const [rows] = await pool.execute(
      `SELECT id, name, year, profileImage, dept, sec, email, mobile,
              parentsmobile, rollno, roomno, wardenname, monthlyLeave,
              takenPerMonth, created_at
       FROM Student
       WHERE id = ?`,
      [studentId]
    );

    // ❌ Student not found
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "STUDENT_NOT_FOUND"
      });
    }

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "STUDENT_PROFILE_FETCHED",
      detail: rows[0]
    });

  } catch (error) {
    console.error("Error fetching student profile:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});



router.get("/studLeaves/:id", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminid;

    // ❌ Not logged in
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    const studentId = Number(req.params.id);

    // ❌ Invalid student ID
    if (!studentId) {
      return res.status(400).json({
        success: false,
        code: "INVALID_STUDENT_ID"
      });
    }

    // 🔍 Fetch student
    const [studentRows] = await pool.execute(
      `SELECT id, name, year, profileImage, dept, sec, email, mobile,
              parentsmobile, rollno, roomno, wardenname, monthlyLeave,
              takenPerMonth, created_at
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

    // 📄 Fetch leaves
    const [leaveRows] = await pool.execute(
      `SELECT *
       FROM Leavetable
       WHERE studId = ?
       ORDER BY appliedDate DESC`,
      [studentId]
    );

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "STUDENT_LEAVES_FETCHED",
      studentDetail: studentRows[0],
      leaves: leaveRows || []
    });

  } catch (error) {
    console.error("Error fetching student leave details:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


router.delete("/deleteLeave/:id", auth, async (req, res) => {
  try {
    const adminId = req.user?.adminid;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED",
        message: "Session expired. Please login again"
      });
    }

    const { id: leaveId } = req.params;

    if (!leaveId || isNaN(leaveId)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_LEAVE_ID",
        message: "Invalid leave selected"
      });
    }

    const [result] = await pool.execute(
      "DELETE FROM Leavetable WHERE id = ?",
      [leaveId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        code: "LEAVE_NOT_FOUND",
        message: "Leave record not found"
      });
    }

    return res.status(200).json({
      success: true,
      code: "LEAVE_DELETED",
      message: "Leave deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting leave:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR",
      message: "Something went wrong. Please try again"
    });
  }
});






router.get("/LeaveType", auth, async (req, res) => {
  try {
    const { type } = req.headers;
    const adminId = req.user?.adminid;

    // ❌ Not logged in
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Verify admin
    const [adminRows] = await pool.execute(
      "SELECT id, username FROM admin WHERE id = ?",
      [adminId]
    );

    if (adminRows.length === 0) {
      return res.status(403).json({
        success: false,
        code: "ADMIN_NOT_FOUND"
      });
    }

    const admin = adminRows[0];

    // 🔍 Fetch students under admin
    const [studentRows] = await pool.execute(
      "SELECT id, name, rollno, profileImage FROM student WHERE wardenname = ?",
      [admin.username]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "NO_STUDENTS_FOUND"
      });
    }

    const studentIds = studentRows.map(s => s.id);

    // ❌ Safety check
    if (studentIds.length === 0) {
      return res.status(404).json({
        success: false,
        code: "NO_STUDENT_IDS"
      });
    }

    // 📄 Fetch leave details
    const placeholders = studentIds.map(() => "?").join(",");
    const query = `
      SELECT 
        l.id AS leaveId,
        l.studId,
        l.leavetype,
        l.start_date,
        l.end_date,
        l.days,
        l.status,
        l.appliedDate,
        l.description,
        s.name,
        s.rollno,
        s.profileImage
      FROM Leavetable l
      JOIN student s ON l.studId = s.id
      WHERE l.status LIKE ? AND s.id IN (${placeholders})
      ORDER BY l.appliedDate DESC
    `;

    const [leaveRows] = await pool.execute(query, [type, ...studentIds]);

    // ❌ No leaves found
    if (leaveRows.length === 0) {
      return res.status(200).json({
        success: true,
        code: "NO_LEAVES_FOUND",
        filteredLeaves: []
      });
    }

    // ✅ Normalize response
    const filteredLeaves = leaveRows.map(row => ({
      studentId: row.studId,
      name: row.name,
      rollno: row.rollno,
      profileImage: row.profileImage,
      leaveId: row.leaveId,
      leaveType: row.leavetype,
      leaveFrom: row.start_date
        ? new Date(row.start_date).toISOString()
        : null,
      leaveTo: row.end_date
        ? new Date(row.end_date).toISOString()
        : null,
      leaveDays: row.days,
      leaveStatus: row.status,
      appliedDate: row.appliedDate
        ? new Date(row.appliedDate).toISOString()
        : null,
      leaveDescription: row.description
    }));

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "LEAVE_TYPE_FETCHED",
      filteredLeaves
    });

  } catch (error) {
    console.error("Error fetching leave details:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});



router.get("/LeaveUpdate/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;   // Leave ID
    const adminId = req.user?.adminid;

    // ❌ Not logged in
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Fetch leave details
    const [leaveRows] = await pool.execute(
      `SELECT id, studId, leavetype, start_date, end_date, days, status,
              appliedDate, description
       FROM Leavetable
       WHERE id = ?`,
      [id]
    );

    if (leaveRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "LEAVE_NOT_FOUND"
      });
    }

    const studLeave = leaveRows[0];

    // 🔍 Fetch student details for this leave
    const [studRows] = await pool.execute(
      `SELECT id, name, year, profileImage, dept, sec, email, mobile,
              parentsmobile, rollno, roomno, wardenname, monthlyLeave,
              takenPerMonth, created_at
       FROM Student
       WHERE id = ?`,
      [studLeave.studId]
    );

    if (studRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "STUDENT_NOT_FOUND"
      });
    }

    const student = studRows[0];

    // ✅ Normalize response
    const result = {
      studentId: student.id,
      name: student.name,
      rollno: student.rollno,
      year: student.year,
      profileImage: student.profileImage,
      dept: student.dept,
      section: student.sec,
      email: student.email,
      mobile: student.mobile,
      parentsMobile: student.parentsmobile,
      roomNo: student.roomno,
      wardenName: student.wardenname,
      monthlyLeave: student.monthlyLeave,
      takenPerMonth: student.takenPerMonth,
      createdAt: student.created_at,

      leaveDetails: {
        leaveId: studLeave.id,
        leaveType: studLeave.leavetype,
        from: studLeave.start_date
          ? new Date(studLeave.start_date).toISOString()
          : null,
        to: studLeave.end_date
          ? new Date(studLeave.end_date).toISOString()
          : null,
        days: studLeave.days,
        status: studLeave.status,
        appliedDate: studLeave.appliedDate
          ? new Date(studLeave.appliedDate).toISOString()
          : null,
        description: studLeave.description
      }
    };

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "LEAVE_DETAILS_FETCHED",
      result
    });

  } catch (error) {
    console.error("Error fetching leave details:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});



router.put("/AcceptLeave/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.adminid;

    // ❌ Not logged in
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Fetch leave
    const [leaveRows] = await pool.execute(
      `SELECT id, studId, leavetype, start_date, end_date, days, status,
              appliedDate, description
       FROM Leavetable
       WHERE id = ?`,
      [id]
    );

    if (leaveRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "LEAVE_NOT_FOUND"
      });
    }

    const leave = leaveRows[0];

    // 🔍 Fetch student
    const [studentRows] = await pool.execute(
      `SELECT id, name, rollno, year, sec, dept, email, ProfileImage
       FROM Student
       WHERE id = ?`,
      [leave.studId]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "STUDENT_NOT_FOUND"
      });
    }

    const student = studentRows[0];

    // ❌ Already accepted
    if (leave.status === "Accepted") {
      return res.status(400).json({
        success: false,
        code: "LEAVE_ALREADY_ACCEPTED"
      });
    }

    // ✅ Update leave status
    await pool.execute(
      "UPDATE Leavetable SET status = ? WHERE id = ?",
      ["Accepted", id]
    );

    // 📧 Email notification
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const content = `
      <div style="max-width:600px;margin:20px auto;padding:20px;border:2px solid #ccc;border-radius:10px;font-family:Arial;background-color:#f9f9f9;">
        <h2 style="text-align:center;color:#333;border-bottom:1px solid #ccc;padding-bottom:10px;">
          Leave Application Status
        </h2>
        <p><strong>Name:</strong> ${student.name}</p>
        <p><strong>Roll No:</strong> ${student.rollno}</p>
        <p><strong>Class:</strong> ${student.year} - ${student.sec}</p>
        <p><strong>Department:</strong> ${student.dept}</p>
        <hr />
        <p><strong>From:</strong> ${new Date(leave.start_date).toLocaleDateString()}</p>
        <p><strong>To:</strong> ${new Date(leave.end_date).toLocaleDateString()}</p>
        <p><strong>Leave Type:</strong> ${leave.leavetype}</p>
        <p><strong>Description:</strong> ${leave.description}</p>
        <h3><strong>Status:</strong> <span style="color:green;">Accepted</span></h3>
      </div>
    `;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: student.email,
      subject: "Leave Application Status",
      html: content
    });

    // ✅ Normalize response
    const result = {
      studentId: student.id,
      name: student.name,
      rollno: student.rollno,
      year: student.year,
      profileImage: student.ProfileImage,
      leaveDetails: {
        leaveId: leave.id,
        leaveType: leave.leavetype,
        from: leave.start_date
          ? new Date(leave.start_date).toISOString()
          : null,
        to: leave.end_date
          ? new Date(leave.end_date).toISOString()
          : null,
        status: "Accepted",
        appliedDate: leave.appliedDate
          ? new Date(leave.appliedDate).toISOString()
          : null,
        description: leave.description
      }
    };

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "LEAVE_ACCEPTED",
      result
    });

  } catch (error) {
    console.error("Error updating leave status:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});


router.put("/RejectLeave/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.adminid;

    // ❌ Not logged in
    if (!adminId) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHORIZED"
      });
    }

    // 🔍 Fetch leave
    const [leaveRows] = await pool.execute(
      `SELECT id, studId, leavetype, start_date, end_date, days, status,
              appliedDate, description
       FROM Leavetable
       WHERE id = ?`,
      [id]
    );

    if (leaveRows.length === 0) {
      return res.status(404).json({
        success: false,
        code: "LEAVE_NOT_FOUND"
      });
    }

    const leave = leaveRows[0];

    // ❌ Already rejected
    if (leave.status === "Rejected") {
      return res.status(400).json({
        success: false,
        code: "LEAVE_ALREADY_REJECTED"
      });
    }

    // ❌ Already accepted (optional safety)
    if (leave.status === "Accepted") {
      return res.status(400).json({
        success: false,
        code: "LEAVE_ALREADY_ACCEPTED"
      });
    }

    // ✅ Update leave status
    await pool.execute(
      "UPDATE Leavetable SET status = ? WHERE id = ?",
      ["Rejected", id]
    );

    // ✅ Normalize response
    const result = {
      leaveId: leave.id,
      studentId: leave.studId,
      leaveType: leave.leavetype,
      from: leave.start_date
        ? new Date(leave.start_date).toISOString()
        : null,
      to: leave.end_date
        ? new Date(leave.end_date).toISOString()
        : null,
      status: "Rejected",
      appliedDate: leave.appliedDate
        ? new Date(leave.appliedDate).toISOString()
        : null,
      description: leave.description
    };

    // ✅ Success
    return res.status(200).json({
      success: true,
      code: "LEAVE_REJECTED",
      result
    });

  } catch (error) {
    console.error("Error rejecting leave:", error);
    return res.status(500).json({
      success: false,
      code: "SERVER_ERROR"
    });
  }
});




const parseDate = (s) => {
  if (!s) return null;
  const d = new Date(s);
  if (isNaN(d)) return null;
  
  return s;
};

router.get("/download-total-leaves-excel/:id", auth, async (req, res) => {
  try {
    // 1️⃣ Admin authentication
    const adminId = req.user?.adminid;
    if (!adminId) {
      return res.status(401).json({ message: "Unauthorized: Admin not logged in" });
    }

    // 2️⃣ Get admin details
    const [adminRows] = await pool.execute(
      "SELECT username FROM admin WHERE id = ?",
      [adminId]
    );

    if (adminRows.length === 0) {
      return res.status(404).json({ message: "Admin record not found" });
    }

    const adminName = adminRows[0].username;

    // 3️⃣ Get studentId from params
    const studentId = req.params.id;

    // 4️⃣ Date range
    const { fromDate, toDate } = req.query;
    if (!fromDate || !toDate) {
      return res.status(400).json({ message: "From and To dates are required" });
    }

    // 5️⃣ Verify student belongs to this admin
    const [studentCheck] = await pool.execute(
      `
      SELECT id, name, dept, sec, rollno
      FROM student
      WHERE id = ? AND wardenname = ?
      `,
      [studentId, adminName]
    );

    if (studentCheck.length === 0) {
      return res.status(404).json({
        message: "Student not found or not under this admin"
      });
    }

    // 6️⃣ Get leave data (even if no leaves → 0)
    const sql = `
      SELECT 
        s.name,
        s.dept,
        s.sec,
        s.rollno,
        COALESCE(SUM(l.days), 0) AS totalLeaves
      FROM student s
      LEFT JOIN LeaveTable l
        ON s.id = l.studId
        AND l.status = 'Accepted'
        AND l.start_date >= ?
        AND l.end_date <= ?
      WHERE s.id = ? AND s.wardenname = ?
      GROUP BY s.id, s.name, s.dept, s.sec, s.rollno
    `;

    const [rows] = await pool.execute(sql, [
      fromDate,
      toDate,
      studentId,
      adminName
    ]);

    // 7️⃣ Create Excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Student Leave Report");

    worksheet.columns = [
      { header: "Student Name", key: "name", width: 22 },
      { header: "Department", key: "dept", width: 15 },
      { header: "Section", key: "sec", width: 10 },
      { header: "Roll No", key: "rollno", width: 15 },
      { header: "Total Leave Days", key: "totalLeaves", width: 20 },
    ];

    worksheet.addRow(rows[0]);
    worksheet.getRow(1).font = { bold: true };

    // 8️⃣ Send Excel file
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Student_Leave_${rows[0].name}_${fromDate}_to_${toDate}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to generate Excel" });
  }
});



router.get("/download-total-leaves-excel", auth,async (req, res) => {
  try {
    // 1️⃣ Get adminId from auth middleware
    const adminId = req.user?.adminid;

    if (!adminId) {
      return res
        .status(401)
        .json({ message: "Unauthorized: Admin not logged in" });
    }

    // 2️⃣ Get admin record
    const [adminRows] = await pool.execute("SELECT username FROM admin WHERE id = ?", [adminId]);

    if (adminRows.length === 0) {
      return res
        .status(404)
        .json({ message: "Admin record not found" });
    }

    const adminName = adminRows[0].username; // 👈 warden name

    // 3️⃣ Get date range
    const { fromDate, toDate } = req.query;

    if (!fromDate || !toDate) {
      return res
        .status(400)
        .json({ message: "From and To dates are required" });
    }

    // 4️⃣ Query students + leaves
    const sql = `
      SELECT 
        s.name,
        s.dept,
        s.sec,
        s.rollno,
        COALESCE(SUM(l.days), 0) AS totalLeaves
      FROM student s
      LEFT JOIN LeaveTable l
        ON s.id = l.studId
        AND l.status = 'Accepted'
        AND l.start_date >= ?
        AND l.end_date <= ?
      WHERE s.wardenname = ?
      GROUP BY s.id, s.name, s.dept, s.sec, s.rollno
      ORDER BY s.name
    `;

    const [rows] = await pool.execute(sql, [fromDate, toDate, adminName]);

    // 5️⃣ Create Excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Total Accepted Leaves");

    worksheet.columns = [
      { header: "Student Name", key: "name", width: 22 },
      { header: "Department", key: "dept", width: 15 },
      { header: "Section", key: "sec", width: 10 },
      { header: "Roll No", key: "rollno", width: 15 },
      { header: "Total Leave Days", key: "totalLeaves", width: 20 },
    ];

    rows.forEach(row => worksheet.addRow(row));
    worksheet.getRow(1).font = { bold: true };

    // 6️⃣ Send file
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Leave_Report_${adminName}_${fromDate}_to_${toDate}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to generate Excel" });
  }
});




module.exports = router;