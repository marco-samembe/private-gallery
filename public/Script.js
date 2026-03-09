const token = localStorage.getItem("token");
if(!token) window.location="login.html";

let allMedia={images:[],videos:[],audio:[],docs:[]};
let currentCategoryFiles=[];
let filteredFiles=[];
let currentIndex=0;

// ===== Drop Area =====
const dropArea = document.getElementById("dropArea");

dropArea.addEventListener("click",()=>document.getElementById("fileInput").click());

dropArea.addEventListener("dragover", e=>{
  e.preventDefault(); dropArea.classList.add("dragover");
});
dropArea.addEventListener("dragleave", e=>{
  e.preventDefault(); dropArea.classList.remove("dragover");
});
dropArea.addEventListener("drop", e=>{
  e.preventDefault(); dropArea.classList.remove("dragover");
  const files = e.dataTransfer.files;
  if(!files.length) return alert("No files detected");
  uploadFiles(files);
});

// ===== File Input Change =====
document.getElementById("fileInput").addEventListener("change", e=>{
  const files = e.target.files;
  if(!files.length) return;
  uploadFiles(files);
});

// ===== Upload Function =====
async function uploadFiles(files){
  const formData = new FormData();
  for(let file of files) formData.append("file", file);

  const res = await fetch("/upload", {
    method: "POST",
    headers: { authorization: token },
    body: formData
  });

  const data = await res.json();
  alert(data.message);
  document.getElementById("fileInput").value = "";
  loadGallery();
}

// ===== Load Gallery (prevent duplicates) =====
async function loadGallery(){
  const res = await fetch("/media",{headers:{authorization:token}});
  const data = await res.json();
  allMedia={images:[],videos:[],audio:[],docs:[]};
  const seen=new Set();
  data.forEach(item=>{
    if(item.deleted) return;
    if(seen.has(item.name)) return; 
    seen.add(item.name);

    if(item.type==="image") allMedia.images.push(item);
    else if(item.type==="video") allMedia.videos.push(item);
    else if(item.type==="audio") allMedia.audio.push(item);
    else allMedia.docs.push(item);
  });
  showTabs();
}

// ===== Tabs =====
function showTabs(){
  document.getElementById("galleryContainer").innerHTML="";
  document.getElementById("backBtn").style.display="none";
  document.getElementById("searchInput").style.display="none";
  document.getElementById("searchInput").value="";
  document.getElementById("tabs").style.display="flex";
}

// ===== Show Category =====
function showCategory(category){
  currentCategoryFiles=allMedia[category];
  filteredFiles=[...currentCategoryFiles];
  currentIndex=0;
  renderGallery(filteredFiles);
  document.getElementById("backBtn").style.display="inline-block";
  document.getElementById("searchInput").style.display="inline-block";
  document.getElementById("searchInput").value="";
  document.getElementById("tabs").style.display="none";
}

// ===== Render Gallery =====
function renderGallery(files){
  const container=document.getElementById("galleryContainer");
  container.innerHTML="";
  files.forEach((item,i)=>{
    const div=document.createElement("div"); div.className="media-item";
    let thumb="";
    if(item.type==="image") thumb=`<img src="${item.url}" class="thumb">`;
    else if(item.type==="video") thumb=`<div class="video-thumb"><video src="${item.url}" class="thumb" muted></video><div class="play-icon">▶</div></div>`;
    else if(item.type==="audio") thumb=`<div class="thumb">🎵</div>`;
    else thumb=`<div class="thumb">📄</div>`;
    div.innerHTML=`${thumb}<div class="media-name">${item.name}</div>`;
    div.onclick=()=>openModal(files,i);
    container.appendChild(div);
  });
}

// ===== Filter/Search =====
function filterFiles(){
  const term=document.getElementById("searchInput").value.toLowerCase();
  const filtered=currentCategoryFiles.filter(f=>f.name.toLowerCase().includes(term));
  renderGallery(filtered);
}

// ===== Back to Tabs =====
function backToTabs(){ showTabs(); }

// ===== Modal =====
function openModal(categoryArray,index){
  currentCategoryFiles=categoryArray;
  currentIndex=index;
  showMedia();
  document.getElementById("modal").style.display="block";
}

function showMedia(){
  const item=currentCategoryFiles[currentIndex];
  const content=document.getElementById("modalContent");
  content.innerHTML="";
  if(!item) return;
  if(item.type==="image") content.innerHTML=`<img src="${item.url}" width="600">`;
  else if(item.type==="video") content.innerHTML=`<video id="modalVideo" src="${item.url}" controls autoplay width="600"></video>`;
  else if(item.type==="audio") content.innerHTML=`<audio id="modalAudio" src="${item.url}" controls autoplay></audio>`;
  else content.innerHTML=`<a href="${item.url}" target="_blank">View/Download ${item.name}</a>`;
}

function closeModal(){
  const video=document.getElementById("modalVideo");
  const audio=document.getElementById("modalAudio");
  if(video) video.pause();
  if(audio) audio.pause();
  document.getElementById("modal").style.display="none";
}

function nextMedia(){
  currentIndex=(currentIndex+1)%currentCategoryFiles.length;
  showMedia();
}

function prevMedia(){
  currentIndex=(currentIndex-1+currentCategoryFiles.length)%currentCategoryFiles.length;
  showMedia();
}

// ===== Dark Mode =====
function toggleDarkMode(){ document.body.classList.toggle("dark-mode"); }

// ===== Logout =====
function logout(){ localStorage.removeItem("token"); window.location="login.html"; }

// Initial Load
loadGallery();