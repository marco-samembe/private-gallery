const express = require("express");
const multer = require("multer");
const sqlite3 = require("sqlite3").verbose();
const session = require("express-session");
const bcrypt = require("bcrypt");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.urlencoded({extended:true}));

app.use(session({
  secret:"love-secret",
  resave:false,
  saveUninitialized:false
}));

app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

const db = new sqlite3.Database("database.db");

db.serialize(()=>{
  db.run(`CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS media(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    type TEXT,
    uploadTime INTEGER
  )`);
});

// Create shared account automatically
const createUser = async ()=>{
  const hash = await bcrypt.hash("1234",10);
  db.run("INSERT OR IGNORE INTO users(username,password) VALUES(?,?)",
  ["love",hash]);
};
createUser();

function auth(req,res,next){
  if(!req.session.user) return res.status(401).send("Login first");
  next();
}

// LOGIN
app.post("/login",(req,res)=>{
  const {username,password} = req.body;
  db.get("SELECT * FROM users WHERE username=?",[username],async (err,user)=>{
    if(!user) return res.send("Wrong credentials");
    const match = await bcrypt.compare(password,user.password);
    if(!match) return res.send("Wrong credentials");
    req.session.user=user;
    res.send("OK");
  });
});

// LOGOUT
app.get("/logout",(req,res)=>{
  req.session.destroy();
  res.send("Logged out");
});

// UPLOAD
const storage = multer.diskStorage({
  destination:(req,file,cb)=> cb(null,"uploads/"),
  filename:(req,file,cb)=> cb(null,Date.now()+"-"+file.originalname)
});
const upload = multer({storage});

app.post("/upload",auth,upload.single("file"),(req,res)=>{
  db.run(
    "INSERT INTO media(filename,type,uploadTime) VALUES(?,?,?)",
    [req.file.filename,req.file.mimetype,Date.now()]
  );
  res.send("Uploaded");
});

// GET MEDIA
app.get("/media",auth,(req,res)=>{
  db.all("SELECT * FROM media ORDER BY uploadTime ASC",(err,rows)=>{
    res.json(rows);
  });
});

// DELETE MEDIA
app.post("/delete",auth,(req,res)=>{
  db.run("DELETE FROM media WHERE id=?",[req.body.id]);
  res.send("Deleted");
});

app.listen(3000,()=>console.log("Running http://localhost:3000"));