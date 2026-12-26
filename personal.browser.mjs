import {chromium} from "playwright"
import {preview} from "vite"
import {readFileSync} from "node:fs"
import {presetAudio} from "./src/lessonAudio.ts"
import {initial} from "./src/arcade/ride.ts"
import assert from "node:assert/strict"
import {tongues,written} from "./src/languages.ts"
const app=await preview({preview:{host:"127.0.0.1",port:4462}})
const b=await chromium.launch({channel:"chrome",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]})
try{
const p=await b.newPage({viewport:{width:390,height:844},permissions:["microphone"],serviceWorkers:"block"})
p.setDefaultTimeout(19000)
const calls=[],errors=[]
p.on("pageerror",e=>errors.push(e.message))
const audioUrl="data:audio/wav;base64,"+readFileSync("public"+presetAudio("ಕಾಫಿ").replace(/mp3$/, "wav")).toString("base64")
await p.route("**/api/**",async r=>{
 const path=new URL(r.request().url()).pathname
 if(path.includes("/personal/"))calls.push([path,r.request().postDataJSON()])
 const json=path.endsWith("status")?{enabled:true,configured:true}:path.endsWith("create")?{token:"11111111-2222-3333-4444-555555555555"}:path.endsWith("interpret")?{ride:initial(),move:{kannada:"ಕಾಫಿ",roman:"Kaafi"},unclear:false}:{audioUrl}
 return r.fulfill({json})
})
const click=name=>p.getByRole("button",{name,exact:true}).click()
await p.goto(app.resolvedUrls.local[0])
await click("Set up my voice")
await p.getByRole("dialog").waitFor()
await p.keyboard.press("Escape")
if (p.viewportSize().width <= 820) await p.getByRole("button", {name:"All tapes",exact:true}).click();
await click("Talk to Ravi")

await p.locator(".arcade textarea").fill("Coffee")
await click("Send")
await click("Set up my voice")
const picker=p.getByLabel("Sample language")
assert.equal(await picker.locator("option").count(),11)
for(const id of Object.keys(tongues)){
 await picker.selectOption(id+"-IN")
 assert.ok(written(await p.locator(".passage").innerText(),id),id)
}
await picker.selectOption("te-IN")
await p.screenshot({path:"artifacts/voice-setup.png"})
await click("Record 12 seconds")
await p.locator("dialog audio").waitFor()
assert.equal(calls.length,0)
assert.ok(await p.getByRole("button",{name:"Save my voice"}).isDisabled())
await p.getByRole("checkbox").check()
await click("Save my voice")
await click("Done")
await p.getByRole("button",{name:"My Kannada",exact:true}).waitFor()
await click("Back")
await p.getByRole("button",{name:"Manage my voice",exact:true}).waitFor()
assert.equal(calls.length,1)
assert.equal(calls[0][1].consent,true)
assert.equal(calls[0][1].language,"te-IN")
assert.equal(Buffer.from(calls[0][1].audio,"base64").toString("ascii",0,4),"RIFF")
await p.reload()
if (p.viewportSize().width <= 820) await p.getByRole("button", {name:"All tapes",exact:true}).click();
await click("Talk to Ravi")

await p.locator(".arcade textarea").fill("Coffee")
await click("Send")
const replay=p.getByRole("button",{name:"My Kannada",exact:true}).last()
await replay.click()
await replay.click()
assert.equal(calls.length,2)
assert.equal(calls[1][1].text,"ಕಾಫಿ")
await click("Back")
await click("Settings")
await click("Manage my voice")
await click("Disconnect voice")
await p.getByRole("button",{name:"Set up my voice"}).waitFor()
assert.equal(calls.length,3)
assert.deepEqual(errors,[])
console.log("Voice setup, review before upload, consent, saved link, replay cache and disconnect passed")
}finally{await b.close();await app.close()}
