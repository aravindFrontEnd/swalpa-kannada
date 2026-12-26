import {chromium} from "playwright";
import {scenes} from "./src/worlds.ts";
import {execFileSync} from "node:child_process";
import {mkdirSync} from "node:fs";
mkdirSync("artifacts",{recursive:true});
const b=await chromium.launch({channel:"chrome",args:["--mute-audio"]});
const viewport={width:1440,height:900};
const page=await b.newPage({viewport,recordVideo:{dir:"artifacts",size:viewport},serviceWorkers:"block"});
page.setDefaultTimeout(6000);
const sounds=[];
const start=Date.now();
const elapsed=()=>Date.now()-start;
const wait=ms=>page.waitForTimeout(ms);
const button=name=>page.getByRole("button",{name,exact:true});
const tap=async(el,clip)=>{
 const pos=await el.boundingBox();
 if(!pos)throw Error(String(el));
 await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2,{steps:12});
 await wait(120);
 await el.click();
 if(clip)sounds.push({clip,at:elapsed()});
};
let trim=0;
try {
 await page.goto("http://127.0.0.1:5195/",{waitUntil:"networkidle"});
 await page.evaluate(()=>document.fonts.ready);
 await page.addStyleTag({content:`.point{width:32px;height:32px;position:fixed;pointer-events:none;top:0;left:0;z-index:9999;border:3px solid white;border-radius:50%;box-shadow:0 0 6px #1119;background:#ffffff6b;translate:-50% -50%}`});
 await page.evaluate(()=>{
  const dot=document.createElement("div");dot.className="point";document.body.append(dot);
  dot.style.left="30%";dot.style.top="87%";
  window.onmousemove=e=>{dot.style.left=e.clientX+"px";dot.style.top=e.clientY+"px"};
  window.onmousedown=()=>dot.animate([{scale:.7},{scale:1.7,background:"#ffc634cc"},{scale:1}],{duration:420});
 });
 trim=elapsed()-100;
 await wait(1300);
 await tap(button("Flower"),scenes[0].items[0].clip);await wait(1350);
 await tap(button("House"),scenes[0].items[1].clip);await wait(1300);
 await tap(button("Market · Lakshmi"));await wait(950);
 await tap(button("Listen"),"/ishita-welcome.mp3");await wait(2850);
 const target=async()=>{const word=await page.locator(".repeat span").innerText();return scenes[2].items.find(v=>v.row[0]===word.trim())};
 await tap(button("Play & find"));
 for(let n=0;n<3;n++){
  const choice=await target();
  sounds.push({at:elapsed(),clip:choice.clip});
  await wait(1300);
  await tap(button(choice.row[2]),choice.clip);
  await wait(1200);
  await tap(button(n===2?"Finish":"Next"));
 }
 await wait(1750);
 await tap(page.locator(".award"));await wait(1500);
 await tap(page.locator(".stamp").nth(3));await wait(800);
 await tap(button("Ticket"),scenes[3].items[1].clip);await wait(1550);
 await tap(page.locator(".talk"));
 await page.locator(".driver-chat").first().waitFor();
 sounds.push({at:elapsed(),clip:"/ratan-welcome.mp3"});
 await wait(3500);
}finally{await page.close();await b.close()}
const args=["-loglevel","error","-y","-ss",String(trim/1000),"-i",await page.video().path()];
const tracks=sounds.map(({clip,at},i)=>{
 args.push("-i","public"+clip);
 return `[${i+1}:a]aresample=44100,adelay=${at-trim}:all=1[a${i}]`;
});
args.push("-filter_complex",tracks.join(";")+";"+sounds.map((_,i)=>"[a"+i+"]").join("")+"amix=inputs="+sounds.length+":normalize=0,alimiter=limit=0.93,apad[out]","-map","0:v","-map","[out]","-shortest","-c:v","libx264","-preset","fast","-crf","18","-pix_fmt","yuv420p","-c:a","aac","-movflags","+faststart","artifacts/Swalpa-Play.mp4");
execFileSync("ffmpeg",args);
