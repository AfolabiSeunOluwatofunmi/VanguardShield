const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const fs = require('fs');
const path = require('path');

ffmpeg.setFfmpegPath(ffmpegPath);
const app = express();
const PORT = 4000;
const SECRET = "vanguardshield_super_secret_2026";

app.use(cors());
app.use(express.static('public'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
if (!fs.existsSync('uploads/processed')) fs.mkdirSync('uploads/processed', {recursive:true});

let videos = [];
function addLog(a){ console.log(a); }

const storage = multer.diskStorage({
 destination: 'uploads/',
 filename: (req,file,cb)=> cb(null, Date.now()+"-"+file.originalname)
});
const upload = multer({storage});

app.get('/api/videos', (req,res)=>{
 const signed = videos.map(v=>{
   const token = jwt.sign({file: v.processedFile}, SECRET, {expiresIn: '120s'});
   return {...v, url: `http://localhost:4000/api/stream/${token}`}
 });
 res.json(signed);
});

app.get('/api/stream/:token', (req,res)=>{
 try{
  const d = jwt.verify(req.params.token, SECRET);
  const fp = path.join(__dirname, 'uploads/processed', d.file);
  if(!fs.existsSync(fp)) return res.status(404).send("File not found");
  res.sendFile(fp);
 }catch(e){ res.status(403).send("URL EXPIRED - Refresh page"); }
});

app.post('/api/upload', upload.single('video'), (req,res)=>{
 const title = req.body.title || "Untitled";
 const input = req.file.path;
 const outFile = `secured_${Date.now()}.mp4`;
 const output = path.join(__dirname, 'uploads/processed', outFile);
 console.log(`PROCESSING ${title}`);

 ffmpeg(input)
  .videoCodec('libx264')
  .size('50%')
  .outputOptions(['-crf 28','-preset fast'])
  .videoFilters([
    `drawtext=fontfile=C\\:/Windows/Fonts/arial.ttf:text='VANGUARD SECURED':fontcolor=white@0.9:fontsize=40:x=20:y=20:box=1:boxcolor=black@0.7:boxborderw=10`,
    `drawtext=fontfile=C\\:/Windows/Fonts/arial.ttf:text='IP TRACKED ${Date.now()}':fontcolor=yellow@0.9:fontsize=28:x=(w-text_w)/2:y=h-80:box=1:boxcolor=black@0.8:boxborderw=10`
  ])
  .on('end', ()=>{
     try{ fs.unlinkSync(input); }catch{}
     const v = {id: Date.now().toString(), title, drmId: "VANGUARD-"+Math.random().toString(36).toUpperCase().slice(0,8), processedFile: outFile, createdAt: new Date()};
     videos.unshift(v);
     console.log(`DONE ${title} WITH WATERMARK`);
     res.json({success:true, video:v});
  })
  .on('error',(err)=>{ console.error(err); res.status(500).json({error:err.message}); })
  .save(output);
});

app.listen(PORT, ()=>{console.log(`VANGUARD PRO running http://localhost:${PORT} on D:\\vanguardshield`);});