const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./config/db');
const admin = require("./routes/admin");
const student = require('./routes/student');
const cookieParser = require("cookie-parser");


const app = express();

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.static('./uploads'));

app.use(cookieParser());

app.use(express.json());
app.use('/admin',admin);
app.use('/student',student);



app.listen(5000,()=>{
    console.log("Listening");
})