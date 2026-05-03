// ── COVER SHEET GENERATOR ────────────────────────────────────────────────────
function openCoverSheet({structure,timetable,notes,todayDay,scheduleDate,meetings,settings,dayLabel}){
  const teacherName=settings?.teacherName||"Teacher";
  const dateStr=scheduleDate?formatDate(scheduleDate):"Today";
  const dayMeetings=scheduleDate?getMeetingsForDate(meetings||{},scheduleDate):[];

  // Merge periods + meetings into a single timeline
  const allItems=[];
  const insertedIds=new Set();
  structure.periods.forEach((p,idx)=>{
    const before=dayMeetings.filter(m=>!insertedIds.has(m.id)&&timeToMins(m.startTime)<timeToMins(p.start));
    before.forEach(m=>{insertedIds.add(m.id);allItems.push({type:"meeting",m});});
    allItems.push({type:"period",p});
    if(idx===structure.periods.length-1){
      dayMeetings.filter(m=>!insertedIds.has(m.id)).forEach(m=>{insertedIds.add(m.id);allItems.push({type:"meeting",m});});
    }
  });

  // Build HTML table rows
  const rows=allItems.map(item=>{
    if(item.type==="meeting"){
      const m=item.m;
      return '<tr style="background:#eff6ff">'
        +'<td style="padding:10px 12px;font-weight:600;color:#1d4ed8;white-space:nowrap">'+m.startTime+'–'+m.endTime+'</td>'
        +'<td style="padding:10px 12px;font-weight:700;color:#1d4ed8">👥 '+(m.title||"Meeting")+'</td>'
        +'<td style="padding:10px 12px;color:#3b82f6">'+(m.location||"")+'</td>'
        +'<td style="padding:10px 12px;color:#64748b;font-style:italic">'+(m.notes||"")+'</td>'
        +'<td style="padding:10px 12px"></td>'
        +'</tr>';
    }
    const p=item.p;
    if(p.type==="break"){
      const isLunch=p.label.toLowerCase().includes("lunch");
      return '<tr style="background:'+(isLunch?"#f0f4ff":"#f8fafc")+'">'
        +'<td style="padding:8px 12px;color:#94a3b8;font-size:13px;white-space:nowrap">'+p.start+'–'+p.end+'</td>'
        +'<td colspan="4" style="padding:8px 12px;color:#94a3b8;font-size:13px">'+(isLunch?"🍽 Lunch":"☕ Break")+'</td>'
        +'</tr>';
    }
    const key='d'+todayDay+'_'+p.id;
    const lesson=timetable[key]||null;
    const note=notes[key]||{};
    const obj=note.objective||"";
    const work=note.materials||"";
    const hw=note.homework;
    return '<tr style="border-bottom:1px solid #e2e8f0">'
      +'<td style="padding:12px;font-size:13px;color:#64748b;white-space:nowrap;vertical-align:top">'+p.start+'–'+p.end+'<br><span style="font-size:11px;color:#94a3b8">'+p.label+'</span></td>'
      +'<td style="padding:12px;font-weight:700;font-size:15px;vertical-align:top;color:'+(lesson?"#1e3a5f":"#94a3b8")+'">'+(lesson?lesson.className:"—")+'</td>'
      +'<td style="padding:12px;vertical-align:top;color:#475569">'+(lesson?(lesson.subject||"")+(lesson.room?'<br><span style="font-size:12px;color:#94a3b8">📍 '+lesson.room+'</span>':""):"")+'</td>'
      +'<td style="padding:12px;vertical-align:top;font-size:13px;color:#334155">'+(obj?'<strong>Objective:</strong> '+obj:"")+(work?'<br><strong>Work/Materials:</strong> '+work:"")+'</td>'
      +'<td style="padding:12px;vertical-align:top;font-size:12px;color:#7c3aed">'+(hw&&hw.title?'📝 HW: '+hw.title+(hw.dueDate?' (due '+formatDate(hw.dueDate)+')':""): "")
      +'<div style="margin-top:8px;border-bottom:1px dashed #e2e8f0;padding-bottom:8px"></div>'
      +'<div style="color:#94a3b8;font-size:11px;min-height:30px">Cover notes:</div>'
      +'</td>'
      +'</tr>';
  }).join("");

  // Build plain text version for sharing
  const shareLines=[];
  shareLines.push("COVER SHEET");
  shareLines.push((structure.name||"School")+" · "+teacherName);
  shareLines.push(dateStr+" · "+dayLabel(todayDay-1));
  shareLines.push("");
  shareLines.push("Teacher absent — please follow plans below");
  shareLines.push("");
  allItems.forEach(item=>{
    if(item.type==="meeting"){
      const m=item.m;
      shareLines.push("MEETING: "+m.startTime+"–"+m.endTime+" "+( m.title||"")+(m.location?" @ "+m.location:""));
    } else {
      const p=item.p;
      if(p.type==="break"){shareLines.push(p.label+": "+p.start+"–"+p.end);return;}
      const key="d"+todayDay+"_"+p.id;
      const lesson=timetable[key]||null;
      const note=notes[key]||{};
      shareLines.push(p.start+"–"+p.end+" "+p.label+": "+(lesson?lesson.className+" "+(lesson.subject||"")+(lesson.room?" @ "+lesson.room:""):"(free)"));
      if(note.objective)shareLines.push("  Objective: "+note.objective);
      if(note.materials)shareLines.push("  Work/Materials: "+note.materials);
    }
  });
  const shareText=shareLines.join("\n");

  const canShare=typeof navigator!=="undefined"&&!!navigator.share;

  const html='<!DOCTYPE html><html><head><meta charset="utf-8">'
    +'<title>Cover Sheet</title>'
    +'<style>'
    +'*{box-sizing:border-box}'
    +'body{font-family:Segoe UI,Arial,sans-serif;max-width:900px;margin:0 auto;padding:24px;color:#1e293b;font-size:14px}'
    +'h1{margin:0;font-size:22px;color:#1e3a5f}'
    +'.urgent{background:#fef2f2;border:2px solid #fecaca;border-radius:12px;padding:12px 16px;margin:16px 0;color:#dc2626;font-weight:700;font-size:15px}'
    +'table{width:100%;border-collapse:collapse;margin-top:16px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden}'
    +'th{background:#1e3a5f;color:white;padding:10px 12px;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:0.5px}'
    +'.footer{margin-top:24px;padding-top:16px;border-top:2px solid #e2e8f0;display:flex;justify-content:space-between;font-size:12px;color:#94a3b8}'
    +'.sign{border-bottom:1px solid #94a3b8;min-width:200px;margin-top:20px;padding-bottom:2px}'
    +'@media print{.no-print{display:none}}'
    +'</style></head><body>'
    +'<div class="no-print" style="display:flex;gap:10px;margin-bottom:20px">'
    +'<button onclick="window.print()" style="padding:10px 20px;background:#1e3a5f;color:white;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer">🖨️ Print / Save PDF</button>'
    +(canShare?'<button onclick="doShare()" style="padding:10px 20px;background:#4F86C6;color:white;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer">📤 Share (WhatsApp / Email)</button>':"")
    +'</div>'
    +'<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #1e3a5f;padding-bottom:12px;margin-bottom:4px">'
    +'<div><h1>📋 Cover Sheet</h1><div style="color:#64748b;font-size:13px;margin-top:4px">'+(structure.name||"School")+" · "+teacherName+'</div></div>'
    +'<div style="text-align:right"><div style="font-size:20px;font-weight:800;color:#1e3a5f">'+dateStr+'</div>'
    +'<div style="font-size:13px;color:#64748b">'+dayLabel(todayDay-1)+'</div></div></div>'
    +'<div class="urgent">⚠️ Teacher absent — please follow the plans below. Thank you!</div>'
    +'<table><thead><tr>'
    +'<th style="width:100px">Time</th>'
    +'<th style="width:80px">Class</th>'
    +'<th style="width:140px">Subject / Room</th>'
    +'<th>Lesson Objective &amp; Work Set</th>'
    +'<th style="width:200px">HW / Cover Notes</th>'
    +'</tr></thead><tbody>'+rows+'</tbody></table>'
    +'<div class="footer">'
    +'<div><div style="font-weight:700;color:#475569;margin-bottom:8px">Cover Teacher Signature:</div><div class="sign"></div></div>'
    +'<div style="text-align:right"><div>Generated by TeacherPA</div><div>'+new Date().toLocaleString("en-GB")+'</div></div>'
    +'</div>'
    +'<script>var _shareText='+JSON.stringify(shareText)+';function doShare(){if(navigator.share){navigator.share({title:"Cover Sheet",text:_shareText});}}<\/script>'
    +'</body></html>';

  const win=window.open("","_blank");
  if(win){win.document.write(html);win.document.close();}
}

// ── AI COVER SHEET ────────────────────────────────────────────────────────────
async function generateAICoverActivities({structure,timetable,notes,todayDay,classes}){
  // Build one AI request per lesson period (skip breaks and meetings)
  const lessonPeriods=structure.periods.filter(p=>p.type==="lesson");
  const results={};

  await Promise.all(lessonPeriods.map(async(p)=>{
    const key="d"+todayDay+"_"+p.id;
    const lesson=timetable[key]||null;
    if(!lesson?.className)return; // empty slot

    const note=notes[key]||{};
    const cls=classes.find(c=>c.className===lesson.className)||lesson;
    const specContext=[
      cls.keyStage&&"Key Stage: "+cls.keyStage,
      cls.yearGroup&&"Year Group: "+cls.yearGroup,
      cls.examBoard&&"Exam Board: "+cls.examBoard,
      cls.qualification&&"Qualification: "+cls.qualification,
      cls.specName&&"Specification: "+cls.specName,
      cls.tier&&"Tier: "+cls.tier,
      cls.setTexts&&"Set Texts: "+cls.setTexts,
    ].filter(Boolean).join(", ");

    const prompt="You are helping a school cover supervisor manage a class while the teacher is absent. "
      +"The cover supervisor has NO subject specialist knowledge. "
      +"Generate a brief, practical self-contained cover activity that students can do independently.\n\n"
      +"Class: "+lesson.className+"\n"
      +"Subject: "+(lesson.subject||"Unknown")+"\n"
      +(specContext?"Context: "+specContext+"\n":"")
      +(note.objective?"Planned lesson objective: "+note.objective+"\n":"")
      +(note.materials?"Planned materials: "+note.materials+"\n":"")
      +"Lesson duration: "+(timeToMins(p.end)-timeToMins(p.start))+" minutes\n\n"
      +"Write 3-5 sentences maximum. Be specific and practical. "
      +"Start with what students should do immediately. "
      +"Include a simple task that requires no teacher explanation. "
      +"If set texts are known, reference them directly with a page or act. "
      +"End with where to find any resources (e.g. 'Worksheets on teacher desk'). "
      +"Do NOT use bullet points. Write as a single clear paragraph.";

    try{
      const response=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:ANTHROPIC_HEADERS,
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:200,
          messages:[{role:"user",content:prompt}],
        }),
      });
      if(!response.ok)return;
      const data=await response.json();
      const text=data.content?.find(b=>b.type==="text")?.text||"";
      results[p.id]=text.trim();
    }catch(e){
      results[p.id]="";
    }
  }));
  return results;
}

async function openAICoverSheet({structure,timetable,notes,todayDay,scheduleDate,meetings,settings,dayLabel,classes}){
  // Open window immediately with loading state
  const win=window.open("","_blank");
  if(!win)return;

  const teacherName=settings?.teacherName||"Teacher";
  const dateStr=scheduleDate?formatDate(scheduleDate):"Today";

  // Show loading screen while AI generates
  win.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>AI Cover Sheet — Generating...</title>'
    +'<style>body{font-family:Segoe UI,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8fafc;color:#1e293b;text-align:center}'
    +'.spinner{width:48px;height:48px;border:5px solid #e2e8f0;border-top-color:#4F86C6;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 20px}'
    +'@keyframes spin{to{transform:rotate(360deg)}}'
    +'</style></head><body>'
    +'<div><div class="spinner"></div>'
    +'<h2 style="color:#1e3a5f;margin:0 0 8px">✨ Generating AI Cover Activities</h2>'
    +'<p style="color:#64748b;margin:0">This takes about 10–15 seconds...</p></div>'
    +'</body></html>');
  win.document.close();

  // Generate AI activities
  let aiActivities={};
  if(ANTHROPIC_API_KEY&&ANTHROPIC_API_KEY!=="YOUR_API_KEY_HERE"){
    aiActivities=await generateAICoverActivities({structure,timetable,notes,todayDay,classes});
  }

  // Now build the full cover sheet with AI column
  const dayMeetings=scheduleDate?getMeetingsForDate(meetings||{},scheduleDate):[];
  const allItems=[];
  const insertedIds=new Set();
  structure.periods.forEach((p,idx)=>{
    const before=dayMeetings.filter(m=>!insertedIds.has(m.id)&&timeToMins(m.startTime)<timeToMins(p.start));
    before.forEach(m=>{insertedIds.add(m.id);allItems.push({type:"meeting",m});});
    allItems.push({type:"period",p});
    if(idx===structure.periods.length-1){
      dayMeetings.filter(m=>!insertedIds.has(m.id)).forEach(m=>{insertedIds.add(m.id);allItems.push({type:"meeting",m});});
    }
  });

  const rows=allItems.map(item=>{
    if(item.type==="meeting"){
      const m=item.m;
      return '<tr style="background:#eff6ff">'
        +'<td style="padding:10px 12px;font-weight:600;color:#1d4ed8;white-space:nowrap">'+m.startTime+"–"+m.endTime+'</td>'
        +'<td style="padding:10px 12px;font-weight:700;color:#1d4ed8">👥 '+(m.title||"Meeting")+'</td>'
        +'<td colspan="3" style="padding:10px 12px;color:#3b82f6">'+(m.location||"")+'</td>'
        +'</tr>';
    }
    const p=item.p;
    if(p.type==="break"){
      const isLunch=p.label.toLowerCase().includes("lunch");
      return '<tr style="background:'+(isLunch?"#f0f4ff":"#f8fafc")+'">'
        +'<td style="padding:8px 12px;color:#94a3b8;font-size:13px;white-space:nowrap">'+p.start+"–"+p.end+'</td>'
        +'<td colspan="4" style="padding:8px 12px;color:#94a3b8;font-size:13px">'+(isLunch?"🍽 Lunch":"☕ Break")+'</td>'
        +'</tr>';
    }
    const key="d"+todayDay+"_"+p.id;
    const lesson=timetable[key]||null;
    const note=notes[key]||{};
    const obj=note.objective||"";
    const aiSuggestion=aiActivities[p.id]||"";
    return '<tr style="border-bottom:1px solid #e2e8f0">'
      +'<td style="padding:12px;font-size:13px;color:#64748b;white-space:nowrap;vertical-align:top">'+p.start+"–"+p.end+'<br><span style="font-size:11px;color:#94a3b8">'+p.label+'</span></td>'
      +'<td style="padding:12px;font-weight:700;font-size:14px;vertical-align:top;color:'+(lesson?"#1e3a5f":"#94a3b8")+'">'+(lesson?lesson.className:"—")+'<br><span style="font-size:12px;color:#64748b;font-weight:400">'+(lesson?lesson.subject||"":"")+'</span></td>'
      +'<td style="padding:12px;vertical-align:top;font-size:13px;color:#334155">'+(obj?"<strong>Planned:</strong><br>"+obj:"<span style='color:#94a3b8'>No plan set</span>")+'</td>'
      +'<td style="padding:12px;vertical-align:top;font-size:13px;color:#4c1d95;background:'+(aiSuggestion?"#faf5ff":"#fefce8")+'">'
      +(aiSuggestion
        ?'<div style="font-size:10px;font-weight:800;color:#7c3aed;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px">✨ AI Cover Activity</div>'+aiSuggestion
        :'<div style="color:#94a3b8;font-size:12px;font-style:italic">Add API key for AI suggestions</div>')
      +'</td>'
      +'<td style="padding:12px;vertical-align:top;font-size:12px;color:#94a3b8;min-width:100px">Cover notes:<br><br><br></td>'
      +'</tr>';
  }).join("");

  const canShare=typeof navigator!=="undefined"&&!!navigator.share;
  const shareText="AI COVER SHEET\n"
    +(structure.name||"School")+" · "+teacherName+"\n"
    +dateStr+" · "+dayLabel(todayDay-1)+"\n\n"
    +"Teacher absent — AI-generated cover activities below\n\n"
    +allItems.filter(i=>i.type==="period"&&i.p.type==="lesson").map(i=>{
      const key="d"+todayDay+"_"+i.p.id;
      const lesson=timetable[key]||null;
      const ai=aiActivities[i.p.id]||"";
      return i.p.start+"\u2013"+i.p.end+" "+(lesson?lesson.className+" "+lesson.subject:"(free)")+"\n"+(ai?"Cover activity: "+ai:"");
    }).filter(Boolean).join("\n\n");

  const finalHtml='<!DOCTYPE html><html><head><meta charset="utf-8"><title>AI Cover Sheet</title>'
    +'<style>*{box-sizing:border-box}body{font-family:Segoe UI,Arial,sans-serif;max-width:1000px;margin:0 auto;padding:24px;color:#1e293b;font-size:14px}'
    +'h1{margin:0;font-size:22px;color:#1e3a5f}.urgent{background:#fef2f2;border:2px solid #fecaca;border-radius:12px;padding:12px 16px;margin:16px 0;color:#dc2626;font-weight:700}'
    +'table{width:100%;border-collapse:collapse;margin-top:16px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden}'
    +'th{background:#1e3a5f;color:white;padding:10px 12px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.5px}'
    +'th.ai-col{background:#4c1d95}.footer{margin-top:24px;padding-top:16px;border-top:2px solid #e2e8f0;display:flex;justify-content:space-between;font-size:12px;color:#94a3b8}'
    +'@media print{.no-print{display:none}}</style></head><body>'
    +'<div class="no-print" style="display:flex;gap:10px;margin-bottom:20px">'
    +'<button onclick="window.print()" style="padding:10px 20px;background:#1e3a5f;color:white;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer">🖨️ Print / Save PDF</button>'
    +(canShare?'<button onclick="doShare()" style="padding:10px 20px;background:#4F86C6;color:white;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer">📤 Share</button>':"")
    +'</div>'
    +'<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #1e3a5f;padding-bottom:12px;margin-bottom:4px">'
    +'<div><h1>✨ AI Cover Sheet</h1><div style="color:#64748b;font-size:13px;margin-top:4px">'+(structure.name||"School")+" · "+teacherName+'</div></div>'
    +'<div style="text-align:right"><div style="font-size:20px;font-weight:800;color:#1e3a5f">'+dateStr+'</div>'
    +'<div style="font-size:13px;color:#64748b">'+dayLabel(todayDay-1)+'</div></div></div>'
    +'<div class="urgent">⚠️ Teacher absent — AI has generated cover activities for each class. No specialist knowledge required.</div>'
    +'<table><thead><tr>'
    +'<th style="width:90px">Time</th>'
    +'<th style="width:110px">Class</th>'
    +'<th style="width:180px">Planned Objective</th>'
    +'<th class="ai-col">✨ AI Cover Activity (no specialist needed)</th>'
    +'<th style="width:100px">Cover Notes</th>'
    +'</tr></thead><tbody>'+rows+'</tbody></table>'
    +'<div style="margin-top:12px;padding:10px 14px;background:#faf5ff;border-radius:8px;border:1px solid #e9d5ff;font-size:12px;color:#6d28d9">'
    +'<strong>✨ About these AI suggestions:</strong> Generated by Claude AI based on the class, year group, subject and any planned objectives. '
    +'Activities are designed to be self-contained — students should be able to work independently without specialist teacher input.'
    +'</div>'
    +'<div class="footer">'
    +'<div><div style="font-weight:700;color:#475569;margin-bottom:8px">Cover Teacher Signature:</div>'
    +'<div style="border-bottom:1px solid #94a3b8;min-width:200px;margin-top:20px;padding-bottom:2px"></div></div>'
    +'<div style="text-align:right"><div>Generated by TeacherPA + Claude AI</div><div>'+new Date().toLocaleString("en-GB")+'</div></div>'
    +'</div>'
    +'<script>var _st='+JSON.stringify(shareText)+';function doShare(){if(navigator.share)navigator.share({title:"AI Cover Sheet",text:_st});}<\/script>'
    +'</body></html>';

  // Replace the loading screen with the final cover sheet
  win.document.open();
  win.document.write(finalHtml);
  win.document.close();
}

import React, { useState, useEffect, useCallback, useRef } from "react";

// ── ANTHROPIC API KEY ─────────────────────────────────────────────────────────
// For testing only — replace with your key from console.anthropic.com
// Remove before public launch — use a backend proxy in production
const ANTHROPIC_API_KEY = "YOUR_API_KEY_HERE";
const ANTHROPIC_HEADERS = {
  "Content-Type": "application/json",
  "x-api-key": ANTHROPIC_API_KEY,
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-allow-browser": "true",
};

// ── Mobile viewport fix ───────────────────────────────────────────────────────
if(typeof document!=="undefined"){
  let vp=document.querySelector("meta[name=viewport]");
  if(!vp){vp=document.createElement("meta");vp.name="viewport";document.head.appendChild(vp);}
  vp.content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no";
  let tc=document.querySelector("meta[name=theme-color]");
  if(!tc){tc=document.createElement("meta");tc.name="theme-color";document.head.appendChild(tc);}
  tc.content="#1e3a5f";
  let aw=document.querySelector("meta[name=apple-mobile-web-app-capable]");
  if(!aw){aw=document.createElement("meta");aw.name="apple-mobile-web-app-capable";document.head.appendChild(aw);}
  aw.content="yes";
}

const pad = n => String(n).padStart(2,"0");
function timeToMins(t){if(!t)return 0;const[h,m]=t.split(":").map(Number);return h*60+m;}
function nowMins(){const d=new Date();return d.getHours()*60+d.getMinutes();}
function nowStr(){const d=new Date();return`${pad(d.getHours())}:${pad(d.getMinutes())}`;}
function minsToDisplay(m){if(m<=0)return"0:00";return`${Math.floor(m/60)}:${pad(m%60)}`;}
function todayISO(){return new Date().toISOString().slice(0,10);}
function todayDisplay(){const d=new Date();return d.toLocaleDateString("en-IE",{weekday:"long",day:"numeric",month:"short"});}
// Timezone-safe: parse an ISO date string as local noon to avoid UTC shift
function parseLocalDate(iso){if(!iso)return null;const[y,m,d]=iso.split("-").map(Number);return new Date(y,m-1,d,12,0,0);}
// Get local ISO string from a Date (avoids UTC conversion)
function localISO(d){return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function darkenHex(hex,amt=40){let c=hex.replace("#","");if(c.length===3)c=c.split("").map(x=>x+x).join("");const num=parseInt(c,16);const r=Math.max(0,(num>>16)-amt);const g=Math.max(0,((num>>8)&0xff)-amt);const b=Math.max(0,(num&0xff)-amt);return`#${pad(r.toString(16))}${pad(g.toString(16))}${pad(b.toString(16))}`;}
function intensify(hex){return darkenHex(hex,50);}

// ── Date helpers ──────────────────────────────────────────────────────────────
// Given a term start date, cycle length, and day number, compute all dates that fall on that cycle day
function getDateForCycleDay(termStart, termEnd, cycleLength, dayNum, holidays){
  if(!termStart||!termEnd)return[];
  const dates=[];
  const start=parseLocalDate(termStart), end=parseLocalDate(termEnd);
  const holidayRanges=(holidays||[]).map(h=>({s:parseLocalDate(h.start),e:parseLocalDate(h.end||h.start)}));
  const isHoliday=d=>{const dl=localISO(d);return holidayRanges.some(r=>dl>=localISO(r.s)&&dl<=localISO(r.e));};
  // Weekday-locked: Day 1=Mon, Day 2=Tue ... Day 5=Fri, Day 6=Mon(WeekB) etc.
  const dowToCycleDay=(dow, weekNum)=>{
    const dayInWeek=dow-1;
    if(cycleLength<=5) return dayInWeek+1;
    return (weekNum%2)*5 + dayInWeek + 1;
  };
  let current=new Date(start), weekNum=0, lastMonday=null;
  while(localISO(current)<=localISO(end)){
    const dow=current.getDay();
    if(dow===1){if(lastMonday===null)weekNum=0;else weekNum++;lastMonday=localISO(current);}
    if(dow!==0&&dow!==6&&!isHoliday(current)){
      const cd=dowToCycleDay(dow, weekNum);
      if(cd===dayNum) dates.push(localISO(current));
    }
    current.setDate(current.getDate()+1);
  }
  return dates;
}

function formatDate(iso){
  if(!iso)return"";
  const d=new Date(iso+"T12:00:00");
  const dd=String(d.getDate()).padStart(2,"0");
  const month=d.toLocaleDateString("en-IE",{month:"long"});
  const yyyy=d.getFullYear();
  return`${dd} ${month} ${yyyy}`;
}

// ── Audio ─────────────────────────────────────────────────────────────────────
function playAlarm(type, volume=0.5){
  try{
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const vol=Math.max(0,Math.min(1,volume));
    const g=ctx.createGain(); g.gain.value=vol; g.connect(ctx.destination);

    if(type==="handbell"){
      // Hand bell: short sharp overtone-rich tone
      [880,1760,2640].forEach((f,i)=>{
        const o=ctx.createOscillator(),og=ctx.createGain();
        o.connect(og);og.connect(g);
        o.frequency.value=f; o.type="sine";
        og.gain.setValueAtTime(0.6/(i+1),ctx.currentTime);
        og.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+1.2);
        o.start(ctx.currentTime); o.stop(ctx.currentTime+1.2);
      });
    } else if(type==="bullhorn"){
      // Bullhorn: harsh buzzy tone with repeating bursts
      [0,0.25,0.5].forEach(delay=>{
        const o=ctx.createOscillator(),og=ctx.createGain();
        o.connect(og);og.connect(g);
        o.frequency.value=440; o.type="sawtooth";
        og.gain.setValueAtTime(0,ctx.currentTime+delay);
        og.gain.linearRampToValueAtTime(0.8,ctx.currentTime+delay+0.02);
        og.gain.setValueAtTime(0.8,ctx.currentTime+delay+0.18);
        og.gain.linearRampToValueAtTime(0,ctx.currentTime+delay+0.22);
        o.start(ctx.currentTime+delay); o.stop(ctx.currentTime+delay+0.25);
      });
    } else if(type==="wolf"){
      // Howling wolf: rising then falling frequency sweep
      const o=ctx.createOscillator(),og=ctx.createGain();
      o.connect(og);og.connect(g);
      o.type="sawtooth";
      o.frequency.setValueAtTime(180,ctx.currentTime);
      o.frequency.linearRampToValueAtTime(520,ctx.currentTime+0.6);
      o.frequency.linearRampToValueAtTime(320,ctx.currentTime+1.0);
      o.frequency.linearRampToValueAtTime(480,ctx.currentTime+1.4);
      o.frequency.linearRampToValueAtTime(200,ctx.currentTime+1.8);
      og.gain.setValueAtTime(0,ctx.currentTime);
      og.gain.linearRampToValueAtTime(0.7,ctx.currentTime+0.1);
      og.gain.setValueAtTime(0.7,ctx.currentTime+1.6);
      og.gain.linearRampToValueAtTime(0,ctx.currentTime+1.9);
      o.start(ctx.currentTime); o.stop(ctx.currentTime+2.0);
    } else if(type==="musicbox"){
      // Musical box: gentle pentatonic arpeggio
      const notes=[523,659,784,1047,1319];
      notes.forEach((f,i)=>{
        const o=ctx.createOscillator(),og=ctx.createGain();
        o.connect(og);og.connect(g);
        o.frequency.value=f; o.type="sine";
        const t=ctx.currentTime+i*0.18;
        og.gain.setValueAtTime(0,t);
        og.gain.linearRampToValueAtTime(0.5,t+0.02);
        og.gain.exponentialRampToValueAtTime(0.001,t+0.7);
        o.start(t); o.stop(t+0.75);
      });
    } else {
      // Default beeps
      [0,0.2,0.4].forEach(d=>{
        const o=ctx.createOscillator(),og=ctx.createGain();
        o.connect(og);og.connect(g);
        o.frequency.value=880;
        og.gain.setValueAtTime(0.5,ctx.currentTime+d);
        og.gain.linearRampToValueAtTime(0,ctx.currentTime+d+0.15);
        o.start(ctx.currentTime+d); o.stop(ctx.currentTime+d+0.18);
      });
    }
  }catch(e){console.warn("Audio error",e);}
}

const SUBJECT_COLORS=["#4F86C6","#E07B54","#5BAD72","#C46BB0","#D4A843","#5BB8C4","#C45E5E","#7B7BC4","#5BAD9E","#C47B5E"];
const SWATCH_PALETTE=["#4F86C6","#E07B54","#5BAD72","#C46BB0","#D4A843","#5BB8C4","#C45E5E","#7B7BC4","#5BAD9E","#C47B5E","#1e3a5f","#475569","#16a34a","#dc2626","#7c3aed","#0891b2","#ea580c","#be185d","#15803d","#b45309"];
const ALARM_TYPES=[{id:"handbell",label:"🔔 Hand Bell"},{id:"bullhorn",label:"📢 Bullhorn"},{id:"wolf",label:"🐺 Howling Wolf"},{id:"musicbox",label:"🎵 Musical Box"}];

// ── DEFAULT TEACHER IMAGE ────────────────────────────────────────────────────
const DEFAULT_TEACHER_IMAGE="data:image/png;base64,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";

// ── PREMIUM FLAG ─────────────────────────────────────────────────────────────
// Set to false to disable premium features (buttons grey out with 👑 badge)
const PREMIUM = true;

function PremiumBtn({onClick, style, children, title}){
  if(PREMIUM){
    return<button style={style} onClick={onClick} title={title}>{children}</button>;
  }
  return<button
    style={{...style, opacity:0.45, cursor:"not-allowed", position:"relative"}}
    onClick={()=>alert("👑 This is a premium feature. Upgrade to unlock export & import.")}
    title="Premium feature"
  >
    {children}
    <span style={{position:"absolute",top:-4,right:-4,fontSize:9,background:"#f59e0b",color:"white",borderRadius:8,padding:"1px 4px",fontWeight:800,lineHeight:1.4}}>👑</span>
  </button>;
}

const TEMPLATE_KEY="tpa_templates";

// ── EXPORT / IMPORT HELPERS ───────────────────────────────────────────────────
function buildBlankEntry(lesson, period, date, template, note){
  return{
    _version:1,
    _type:"lessonPlan",
    className:lesson?.className||"",
    subject:lesson?.subject||"",
    room:lesson?.room||"",
    period:period?.label||"",
    periodStart:period?.start||"",
    periodEnd:period?.end||"",
    date:date||"",
    templateId:template?.id||"standard",
    templateName:template?.name||"Standard Lesson",
    fields:(template?.fields||[]).map(f=>({id:f.id,label:f.label,value:note?.[f.id]||""})),
  };
}

function downloadJSON(data, filename){
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=filename;
  a.click();
}

function exportSingleLesson(lesson, period, date, template, noteKey, notes){
  const note=notes[noteKey]||notes[lesson?.key]||{};
  const entry=buildBlankEntry(lesson,period,date,template,note);
  const safeName=`${lesson?.className||"lesson"}_${date||"draft"}_${(period?.label||"").replace(/\s/g,"")}.json`;
  downloadJSON(entry,safeName);
}

function exportBulkClass(classInfo, allOccurrences, getTemplate, customTemplates, notes){
  const entries=allOccurrences.map(({key,date,period,lesson})=>{
    const noteKey=date?`${key}_${date}`:key;
    const note=notes[noteKey]||notes[key]||{};
    const templateId=note._templateId||"standard";
    const template=getTemplate(templateId,customTemplates);
    return buildBlankEntry(lesson,period,date,template,note);
  });
  const safeName=`${classInfo.className}_bulk_plans.json`;
  downloadJSON(entries,safeName);
}

function exportUnitPlans(unit, classInfo, unitOccurrences, getTemplate, customTemplates, notes){
  const entries=unitOccurrences.map(({key,date,period,lesson,note})=>{
    const templateId=note._templateId||"standard";
    const template=getTemplate(templateId,customTemplates);
    return buildBlankEntry(lesson,period,date,template,note);
  });
  const safeName=`${classInfo.className}_unit_${unit.title.replace(/\s+/g,"_")}.json`;
  downloadJSON(entries,safeName);
}
const UNITS_KEY="tpa_units";
const SOW_KEY="tpa_sow_descriptions"; // {className: description}
function loadSowDescriptions(){try{const v=localStorage.getItem(SOW_KEY);return v?JSON.parse(v):{};}catch{}return{};}
function saveSowDescriptions(d){localStorage.setItem(SOW_KEY,JSON.stringify(d));}
function loadUnits(){try{const v=localStorage.getItem(UNITS_KEY);return v?JSON.parse(v):[];}catch{return[];}}
function saveUnitsToStorage(u){localStorage.setItem(UNITS_KEY,JSON.stringify(u));}

const UNIT_LEVELS=[
  {id:"light",label:"Lightweight",desc:"Title, outcomes, date range",icon:"📋"},
  {id:"medium",label:"Medium",desc:"+ Key vocab, assessment, resources",icon:"📚"},
  {id:"full",label:"Full Scheme",desc:"+ Curriculum links, differentiation",icon:"🗂"},
];
const SUBDIVISION_TYPES=["Unit","Section","Topic","Module"];
const UNIT_STATUS=[
  {id:"planning",label:"Planning",color:"#94a3b8"},
  {id:"active",label:"Active",color:"#4F86C6"},
  {id:"complete",label:"Complete",color:"#16a34a"},
];

const BUILT_IN_TEMPLATES=[
  {id:"standard",name:"Standard Lesson",icon:"📋",builtIn:true,fields:[
    {id:"objective",label:"Lesson Objective",icon:"🎯",placeholder:"What will students learn?"},
    {id:"starter",label:"Starter Activity",icon:"🚀",placeholder:"Hook or warm-up activity..."},
    {id:"materials",label:"Materials Required",icon:"📦",placeholder:"Resources, equipment, handouts..."},
    {id:"mainActivity",label:"Main Activity",icon:"📚",placeholder:"Core teaching and learning activities..."},
    {id:"differentiation",label:"Differentiation",icon:"♿",placeholder:"Support and extension strategies..."},
    {id:"reflection",label:"Reflection",icon:"💭",placeholder:"How did it go? What to change?"},
  ]},
  {id:"inquiry",name:"Inquiry / Discovery",icon:"🔬",builtIn:true,fields:[
    {id:"essentialQ",label:"Essential Question",icon:"❓",placeholder:"The driving question for this lesson..."},
    {id:"priorKnowledge",label:"Prior Knowledge",icon:"🧠",placeholder:"What students already know..."},
    {id:"investigation",label:"Investigation",icon:"🔍",placeholder:"Discovery activities and tasks..."},
    {id:"resources",label:"Resources",icon:"📦",placeholder:"Materials and sources needed..."},
    {id:"discussion",label:"Discussion Prompts",icon:"💬",placeholder:"Questions to guide discussion..."},
    {id:"assessment",label:"Assessment",icon:"✅",placeholder:"How will you assess understanding?"},
    {id:"reflection",label:"Reflection",icon:"💭",placeholder:"How did it go?"},
  ]},
  {id:"discussion",name:"Discussion-Based",icon:"💬",builtIn:true,fields:[
    {id:"intention",label:"Learning Intention",icon:"🎯",placeholder:"We are learning to..."},
    {id:"successCriteria",label:"Success Criteria",icon:"✅",placeholder:"I can... statements"},
    {id:"vocabulary",label:"Key Vocabulary",icon:"📖",placeholder:"Important terms and definitions..."},
    {id:"questions",label:"Discussion Questions",icon:"❓",placeholder:"Guiding questions..."},
    {id:"grouping",label:"Grouping Strategy",icon:"👥",placeholder:"How students will be grouped..."},
    {id:"reflection",label:"Reflection",icon:"💭",placeholder:"How did it go?"},
  ]},
  {id:"direct",name:"Direct Instruction",icon:"📝",builtIn:true,fields:[
    {id:"goal",label:"Learning Goal",icon:"🎯",placeholder:"By the end students will..."},
    {id:"hook",label:"Hook / Engage",icon:"🚀",placeholder:"How will you capture attention?"},
    {id:"explain",label:"Explain",icon:"💡",placeholder:"Key concepts to explain..."},
    {id:"model",label:"Model / Demonstrate",icon:"👁",placeholder:"What you will model..."},
    {id:"guided",label:"Guided Practice",icon:"🤝",placeholder:"Supported practice activities..."},
    {id:"independent",label:"Independent Practice",icon:"✏️",placeholder:"Students working alone..."},
    {id:"check",label:"Check for Understanding",icon:"✅",placeholder:"Exit ticket or formative check..."},
    {id:"reflection",label:"Reflection",icon:"💭",placeholder:"How did it go?"},
  ]},
  {id:"project",name:"Project / Creative",icon:"🎨",builtIn:true,fields:[
    {id:"brief",label:"Project Brief",icon:"📋",placeholder:"The project overview and goals..."},
    {id:"skills",label:"Skills Focus",icon:"⚡",placeholder:"Key skills being developed..."},
    {id:"resources",label:"Resources",icon:"📦",placeholder:"Materials and tools needed..."},
    {id:"milestones",label:"Milestones",icon:"🏁",placeholder:"Checkpoints and deliverables..."},
    {id:"criteria",label:"Assessment Criteria",icon:"✅",placeholder:"How work will be evaluated..."},
    {id:"reflection",label:"Reflection",icon:"💭",placeholder:"How did it go?"},
  ]},
];

function loadTemplates(){
  try{const v=localStorage.getItem(TEMPLATE_KEY);return v?JSON.parse(v):[];}catch{return[];}
}
function saveTemplates(t){localStorage.setItem(TEMPLATE_KEY,JSON.stringify(t));}
function getAllTemplates(custom){return[...BUILT_IN_TEMPLATES,...(custom||[])];}
function getTemplate(id,custom){return getAllTemplates(custom).find(t=>t.id===id)||BUILT_IN_TEMPLATES[0];}

const KEYS={structure:"tpa_structure",timetable:"tpa_timetable",notes:"tpa_notes",colors:"tpa_colors",classColors:"tpa_classcolors",subjectColors:"tpa_subjectcolors",roomColors:"tpa_roomcolors",today:"tpa_today",settings:"tpa_settings",schoolData:"tpa_schooldata"};
const ONBOARDING_KEY="tpa_onboarding_done";
function load(k,fb){try{const v=localStorage.getItem(k);return v?JSON.parse(v):fb;}catch{return fb;}}
function save(k,v){localStorage.setItem(k,JSON.stringify(v));}

// ── CURRICULUM DATA ──────────────────────────────────────────────────────────
const EXAM_BOARDS=["AQA","Edexcel","OCR","WJEC","Eduqas","Cambridge International","BTEC","CTEC","Cambridge Nationals","Other"];
const KEY_STAGES=["KS3","KS4","KS5","KS3/4","Mixed","Other"];
const QUALIFICATIONS={
  KS3:["National Curriculum","Other"],
  KS4:["GCSE","IGCSE","BTEC Tech Award","Cambridge National","Other"],
  KS5:["A Level","AS Level","BTEC Level 3","Cambridge International A Level","Pre-U","Other"],
  "KS3/4":["National Curriculum","GCSE","Other"],
  Mixed:["Mixed","Other"],
  Other:["Other"],
};
const SUBJECTS=[
  "English Language","English Literature","Mathematics","Further Mathematics",
  "Biology","Chemistry","Physics","Combined Science","Science",
  "History","Geography","Religious Studies","Philosophy & Ethics",
  "French","Spanish","German","Mandarin","Latin","Modern Foreign Languages",
  "Art & Design","Drama","Music","Media Studies","Film Studies",
  "Physical Education","Computing","ICT","Design & Technology","Food Technology",
  "Business Studies","Economics","Psychology","Sociology","Law",
  "Politics","Classical Civilisation","Ancient History",
  "Health & Social Care","Travel & Tourism","Hospitality","Engineering",
  "Creative Writing","English Language & Literature","Communication & Culture",
  "BTEC Business","BTEC Science","BTEC Sport","BTEC Art & Design",
  "CTEC IT","CTEC Engineering","Cambridge National Health & Social Care",
  "Other"
];

// Common specs by board+qualification+subject (used for suggestions)
const COMMON_SPECS={
  "AQA|GCSE|English Literature":"English Literature (8702)",
  "AQA|GCSE|English Language":"English Language (8700)",
  "AQA|GCSE|Mathematics":"Mathematics (8300)",
  "AQA|GCSE|Biology":"Biology (8461)",
  "AQA|GCSE|Chemistry":"Chemistry (8462)",
  "AQA|GCSE|Physics":"Physics (8463)",
  "AQA|GCSE|Combined Science":"Combined Science: Trilogy (8464)",
  "AQA|GCSE|History":"History (8145)",
  "AQA|GCSE|Geography":"Geography (8035)",
  "AQA|GCSE|French":"French (8658)",
  "AQA|GCSE|Spanish":"Spanish (8698)",
  "AQA|GCSE|Religious Studies":"Religious Studies (8062)",
  "AQA|A Level|English Literature":"English Literature A (7712)",
  "AQA|A Level|English Language":"English Language (7702)",
  "AQA|A Level|Mathematics":"Mathematics (7357)",
  "AQA|A Level|Biology":"Biology (7402)",
  "AQA|A Level|Chemistry":"Chemistry (7405)",
  "AQA|A Level|Physics":"Physics (7408)",
  "AQA|A Level|History":"History (7042)",
  "AQA|A Level|Geography":"Geography (7037)",
  "AQA|A Level|Psychology":"Psychology (7182)",
  "AQA|A Level|Sociology":"Sociology (7192)",
  "Edexcel|GCSE|English Literature":"English Literature (1ET0)",
  "Edexcel|GCSE|English Language":"English Language (1EN0)",
  "Edexcel|GCSE|Mathematics":"Mathematics (1MA1)",
  "Edexcel|GCSE|History":"History (1HI0)",
  "Edexcel|GCSE|Geography":"Geography B (1GB0)",
  "Edexcel|A Level|English Literature":"English Literature (9ET0)",
  "Edexcel|A Level|Mathematics":"Mathematics (9MA0)",
  "Edexcel|A Level|History":"History (9HI0)",
  "OCR|GCSE|English Literature":"English Literature (J352)",
  "OCR|GCSE|English Language":"English Language (J351)",
  "OCR|GCSE|Mathematics":"Mathematics A (J560)",
  "OCR|A Level|English Literature":"English Literature (H472)",
  "OCR|A Level|Mathematics":"Mathematics A (H240)",
};

// ── DEMO DATA (test phase only — remove before production) ───────────────────
const DEMO_DATA={
  structure:{
    name:"Oakfield Academy",
    cycleLength:5,
    dayLabels:["Monday","Tuesday","Wednesday","Thursday","Friday"],
    periods:[
      {id:"p1",label:"Period 1",start:"08:45",end:"09:45",type:"lesson"},
      {id:"p2",label:"Period 2",start:"09:45",end:"10:45",type:"lesson"},
      {id:"brk",label:"Break",start:"10:45",end:"11:05",type:"break"},
      {id:"p3",label:"Period 3",start:"11:05",end:"12:05",type:"lesson"},
      {id:"p4",label:"Period 4",start:"12:05",end:"13:05",type:"lesson"},
      {id:"lunch",label:"Lunch",start:"13:05",end:"13:45",type:"break"},
      {id:"p5",label:"Period 5",start:"13:45",end:"14:45",type:"lesson"},
    ],
  },
  schoolData:{
    saved:true,
    termStart:"2026-04-13",
    termEnd:"2026-06-26",
    holidays:[
      {id:1,label:"Half Term",start:"2026-05-25",end:"2026-05-29"},
    ],
  },
  timetable:{
    // Monday — Day 1
    "d1_p1":{className:"10B",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 10",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"An Inspector Calls, Macbeth, AQA Poetry Anthology",customSpecNotes:"AO1: Read, understand and respond. AO2: Language, form and structure. AO3: Relationship between texts and contexts."},
    "d1_p2":{className:"7A",subject:"English Literature",room:"E4",keyStage:"KS3",yearGroup:"Year 7",examBoard:"AQA",qualification:"National Curriculum",specName:"KS3 English",setTexts:"Holes, Boy, Various poetry"},
    "d1_p3":{className:"12A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 12",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"Hamlet, The Handmaid's Tale, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    "d1_p4":{className:"9C",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 9",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"Macbeth, A Christmas Carol, AQA Poetry Anthology"},
    "d1_p5":{className:"13A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 13",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"The Great Gatsby, Hamlet, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    // Tuesday — Day 2
    "d2_p1":{className:"12A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 12",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"Hamlet, The Handmaid's Tale, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    "d2_p2":{className:"10B",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 10",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"An Inspector Calls, Macbeth, AQA Poetry Anthology",customSpecNotes:"AO1: Read, understand and respond. AO2: Language, form and structure. AO3: Relationship between texts and contexts."},
    "d2_p3":{className:"9C",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 9",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"Macbeth, A Christmas Carol, AQA Poetry Anthology"},
    "d2_p4":{className:"7A",subject:"English Literature",room:"E4",keyStage:"KS3",yearGroup:"Year 7",examBoard:"AQA",qualification:"National Curriculum",specName:"KS3 English",setTexts:"Holes, Boy, Various poetry"},
    "d2_p5":{className:"13A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 13",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"The Great Gatsby, Hamlet, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    // Wednesday — Day 3
    "d3_p1":{className:"9C",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 9",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"Macbeth, A Christmas Carol, AQA Poetry Anthology"},
    "d3_p2":{className:"13A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 13",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"The Great Gatsby, Hamlet, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    "d3_p3":{className:"10B",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 10",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"An Inspector Calls, Macbeth, AQA Poetry Anthology",customSpecNotes:"AO1: Read, understand and respond. AO2: Language, form and structure. AO3: Relationship between texts and contexts."},
    "d3_p4":{className:"12A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 12",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"Hamlet, The Handmaid's Tale, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    // Thursday — Day 4
    "d4_p1":{className:"13A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 13",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"The Great Gatsby, Hamlet, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    "d4_p2":{className:"9C",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 9",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"Macbeth, A Christmas Carol, AQA Poetry Anthology"},
    "d4_p3":{className:"7A",subject:"English Literature",room:"E4",keyStage:"KS3",yearGroup:"Year 7",examBoard:"AQA",qualification:"National Curriculum",specName:"KS3 English",setTexts:"Holes, Boy, Various poetry"},
    "d4_p4":{className:"10B",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 10",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"An Inspector Calls, Macbeth, AQA Poetry Anthology",customSpecNotes:"AO1: Read, understand and respond. AO2: Language, form and structure. AO3: Relationship between texts and contexts."},
    "d4_p5":{className:"12A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 12",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"Hamlet, The Handmaid's Tale, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    // Friday — Day 5
    "d5_p1":{className:"7A",subject:"English Literature",room:"E4",keyStage:"KS3",yearGroup:"Year 7",examBoard:"AQA",qualification:"National Curriculum",specName:"KS3 English",setTexts:"Holes, Boy, Various poetry"},
    "d5_p2":{className:"12A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 12",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"Hamlet, The Handmaid's Tale, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    "d5_p3":{className:"13A",subject:"English Literature",room:"E4",keyStage:"KS5",yearGroup:"Year 13",examBoard:"AQA",qualification:"A Level",specName:"English Literature A (7712)",specCode:"7712",setTexts:"The Great Gatsby, Hamlet, AQA Poetry Anthology (Love through the Ages)",customSpecNotes:"AO1: Informed personal response. AO2: Language, form, structure. AO3: Contexts. AO4: Connections across texts. AO5: Informed judgements about literary quality."},
    "d5_p4":{className:"9C",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 9",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"Macbeth, A Christmas Carol, AQA Poetry Anthology"},
    "d5_p5":{className:"10B",subject:"English Literature",room:"E4",keyStage:"KS4",yearGroup:"Year 10",examBoard:"AQA",qualification:"GCSE",specName:"English Literature (8702)",specCode:"8702",tier:"Higher",setTexts:"An Inspector Calls, Macbeth, AQA Poetry Anthology",customSpecNotes:"AO1: Read, understand and respond. AO2: Language, form and structure. AO3: Relationship between texts and contexts."},
  },
  notes:{
    // Year 10B English — GCSE class, mixed planning
    "d1_p1":{_templateId:"standard",objective:"An Inspector Calls: Act 1 — Birling's character and dramatic irony",starter:"What do you already know about 1912 society? Think-pair-share",materials:"Play text, character grid handout",differentiation:"Higher: analyse Priestley's intentions; Foundation: scaffold with sentence starters",homework:{title:"Character profile: Arthur Birling (one page)",dueDate:"2026-04-20"}},
    "d2_p2":{_templateId:"standard",objective:"An Inspector Calls: Act 2 — Sheila and Gerald's relationship",starter:"Recap quiz — 5 questions on Act 1",materials:"Play text, annotation guide"},
    "d3_p3":{_templateId:"standard",objective:"Writing to persuade: structural features of speeches",starter:"Model speech — Barack Obama inauguration (extract)",materials:"Printed extract, DAFOREST poster"},
    "d5_p5":{_templateId:"standard",objective:"Literature essay technique: PEE structure and embedding quotations",materials:"Sample essays (graded), mark scheme"},
    // Year 7A English — KS3, engaged class
    "d1_p2":{_templateId:"standard",objective:"Introduction to creative writing — show don't tell",starter:"Hot seating: describe a photo without naming what you see",materials:"Stimulus images, sentence expansion prompts",homework:{title:"Descriptive paragraph: a busy market",dueDate:"2026-04-17"}},
    "d2_p4":{_templateId:"standard",objective:"Reading for meaning: inference and deduction skills",starter:"Image prediction — what will this story be about?",materials:"Extract from Holes by Louis Sachar"},
    "d4_p3":{_templateId:"standard",objective:"Grammar focus: varied sentence structures for effect",materials:"Mentor texts, editing checklist"},
    // Year 12A English Literature — A Level
    "d1_p3":{_templateId:"standard",objective:"Hamlet: Act 3 Scene 1 — close reading of the soliloquy",starter:"Students read aloud, first annotations in pairs",materials:"Arden edition, AQA mark scheme extract",differentiation:"Extension: compare to Olivier and Tennant performances",homework:{title:"800-word essay: how does Shakespeare present Hamlet's indecision?",dueDate:"2026-04-22"}},
    "d2_p1":{_templateId:"standard",objective:"Hamlet: the revenge tragedy genre — context and conventions",materials:"Genre overview handout, Kyd's The Spanish Tragedy (extract)"},
    "d4_p5":{_templateId:"standard",objective:"Unseen poetry: approaching an unfamiliar poem in the exam",starter:"Cold read: Simon Armitage — Remains",materials:"AQA specimen paper"},
    // Year 13A English Lit — A Level Year 2, exam pressure
    "d1_p5":{_templateId:"standard",objective:"The Great Gatsby: Chapter 5 — Daisy and Gatsby reunited",starter:"Predict: what will happen when they meet again?",materials:"Novel, symbolism tracker",differentiation:"Higher: link to American Dream thesis; All: close reading of green light passage",homework:{title:"Comparative paragraph: Gatsby and Hamlet — illusion vs reality",dueDate:"2026-04-21"}},
    "d2_p5":{_templateId:"standard",objective:"Comparative essay structure: weaving texts together",materials:"Model comparative essay (A grade), annotated"},
    "d3_p2":{_templateId:"standard",objective:"Revision: contextual factors in Gatsby — jazz age, prohibition",materials:"Context cards, timeline"},
    // Year 9C English — mixed ability, lively
    "d1_p4":{_templateId:"standard",objective:"Macbeth Act 1: introducing the play and its world",starter:"Weird Sisters soundscape — what do you picture?",materials:"Play text, Elizabethan context one-pager"},
    "d3_p1":{_templateId:"standard",objective:"Macbeth: analysing Lady Macbeth's manipulation (Act 1 Scene 7)",materials:"Text extract, highlighters"},
    "d4_p2":{_templateId:"standard",objective:"Spoken language: preparing and delivering a persuasive speech",materials:"Assessment criteria, planning frame",homework:{title:"Draft your 2-minute speech on a topic that matters to you",dueDate:"2026-04-24"}},
  },
  settings:{
    teacherName:"Ms. Thompson",
    darkMode:false,
    fontSize:"medium",
    warn1Mins:10,
    warn2Mins:3,
    alarmEnabled:false,
    alarmMins:5,
    alarmSound:"handbell",
    alarmVolume:0.6,
  },
};

function loadDemoData(setStructure,setTimetable,setNotes,setSchoolData,setSettings){
  setStructure(DEMO_DATA.structure);
  setTimetable(DEMO_DATA.timetable);
  setNotes(DEMO_DATA.notes);
  setSchoolData(DEMO_DATA.schoolData);
  setSettings(s=>({...s,...DEMO_DATA.settings}));
  // Persist immediately
  const KEYS={structure:"tpa_structure",timetable:"tpa_timetable",notes:"tpa_notes",schoolData:"tpa_schooldata",settings:"tpa_settings"};
  localStorage.setItem(KEYS.structure,JSON.stringify(DEMO_DATA.structure));
  localStorage.setItem(KEYS.timetable,JSON.stringify(DEMO_DATA.timetable));
  localStorage.setItem(KEYS.notes,JSON.stringify(DEMO_DATA.notes));
  localStorage.setItem(KEYS.schoolData,JSON.stringify(DEMO_DATA.schoolData));
  localStorage.setItem(KEYS.settings,JSON.stringify({...DEMO_DATA.settings}));
}

function purgeAllData(){
  const keys=["tpa_structure","tpa_timetable","tpa_notes","tpa_schooldata","tpa_settings",
    "tpa_classcolors","tpa_subjectcolors","tpa_roomcolors","tpa_templates","tpa_units",
    "tpa_meetings","tpa_covers","tpa_today",ONBOARDING_KEY,SOW_KEY];
  keys.forEach(k=>localStorage.removeItem(k));
}

const DEFAULT_STRUCTURE={name:"My School",cycleLength:5,dayLabels:[],periods:[
  {id:"p1",label:"Period 1",start:"08:45",end:"09:30",type:"lesson"},
  {id:"p2",label:"Period 2",start:"09:30",end:"10:15",type:"lesson"},
  {id:"brk",label:"Break",start:"10:15",end:"10:30",type:"break"},
  {id:"p3",label:"Period 3",start:"10:30",end:"11:15",type:"lesson"},
  {id:"p4",label:"Period 4",start:"11:15",end:"12:00",type:"lesson"},
  {id:"lunch",label:"Lunch",start:"12:00",end:"12:45",type:"break"},
  {id:"p5",label:"Period 5",start:"12:45",end:"13:30",type:"lesson"},
  {id:"p6",label:"Period 6",start:"13:30",end:"14:15",type:"lesson"},
  {id:"p7",label:"Period 7",start:"14:15",end:"15:00",type:"lesson"},
]};
const DEFAULT_SCHOOL={termStart:"",termEnd:"",holidays:[],saved:false};
const DEFAULT_SETTINGS={teacherName:"",teacherPhoto:null,fontSize:"medium",darkMode:false,warn1Mins:10,warn2Mins:5,alarmEnabled:false,alarmMins:5,alarmSound:"handbell",alarmVolume:0.6};

function getDayLabels(n,style){
  const s=["Mon","Tue","Wed","Thu","Fri"],f=["Monday","Tuesday","Wednesday","Thursday","Friday"];
  const letters="ABCDEFGHIJ".slice(0,n).split("");
  if(n===5)return style==="full"?f:s;
  if(n===10){const h=style==="full"?f:s;return[...h.map(d=>d+" A"),...h.map(d=>d+" B")];}
  // 6–9 day cycles
  if(style==="dayLetter")return letters.map(l=>`Day ${l}`);
  if(style==="letter")return letters;
  return Array.from({length:n},(_,i)=>`Day ${i+1}`);
}

function getClasses(timetable,structure){
  const map={};
  const CURR_FIELDS=["subject","room","keyStage","yearGroup","examBoard","qualification","specName","specCode","tier","setTexts","customSpecNotes"];
  structure.periods.forEach(p=>{
    if(p.type!=="lesson")return;
    for(let d=1;d<=structure.cycleLength;d++){
      const key=`d${d}_${p.id}`,lesson=timetable[key];
      if(!lesson?.className)continue;
      if(!map[lesson.className]){
        map[lesson.className]={className:lesson.className,slots:[]};
        CURR_FIELDS.forEach(f=>map[lesson.className][f]="");
      }
      // Update any curriculum field that is currently empty but present in this slot
      CURR_FIELDS.forEach(f=>{if(!map[lesson.className][f]&&lesson[f])map[lesson.className][f]=lesson[f];});
      map[lesson.className].slots.push({key,dayNum:d,period:p,lesson});
    }
  });
  return Object.values(map).sort((a,b)=>a.className.localeCompare(b.className));
}

// Break note key: per-day, per-break
function slotNoteKey(dayNum, periodId){return`slot_d${dayNum}_${periodId}`;}
// Traffic light planning status
// Returns "red" | "amber" | "green"
function planStatus(note, template){
  if(!note)return"red";
  const fields=template?.fields||[{id:"objective"},{id:"materials"},{id:"starter"},{id:"differentiation"}];
  // Exclude reflection from completeness check (filled after lesson)
  const checkFields=fields.filter(f=>f.id!=="reflection");
  const filled=checkFields.filter(f=>note[f.id]&&note[f.id].trim()).length;
  if(filled===0)return"red";
  if(filled<checkFields.length)return"amber";
  return"green";
}
const TRAFFIC={
  red:{bg:"#fee2e2",dot:"#ef4444",label:"Not planned"},
  amber:{bg:"#fef9c3",dot:"#f59e0b",label:"In progress"},
  green:{bg:"#dcfce7",dot:"#16a34a",label:"Complete"},
};
// Returns a compact spec badge string for a timetable entry
function specBadge(lesson){
  if(!lesson)return null;
  const parts=[];
  if(lesson.keyStage)parts.push(lesson.keyStage);
  if(lesson.yearGroup)parts.push(lesson.yearGroup);
  if(lesson.examBoard)parts.push(lesson.examBoard);
  if(lesson.qualification)parts.push(lesson.qualification);
  if(lesson.tier)parts.push(lesson.tier);
  return parts.length?parts.join(" · "):null;
}

function TrafficDot({status,size=10}){
  const c=TRAFFIC[status]||TRAFFIC.red;
  return<div style={{width:size,height:size,borderRadius:"50%",background:c.dot,flexShrink:0,boxShadow:`0 0 0 2px ${c.bg}`}}/>;
}

function breakNoteKey(dayNum, period){const id=typeof period==="string"?period:(period?.id||period?.start||"brk");const safe=id.replace(/[^a-zA-Z0-9]/g,"_");return`brk_d${dayNum}_${safe}`;}

const BREAK_TYPES=[
  {id:"free",label:"Free",color:"#22c55e",icon:"☕"},
  {id:"duty",label:"Duty",color:"#f97316",icon:"🦺"},
  {id:"other",label:"Other",color:"#94a3b8",icon:"📌"},
];
function breakTypeInfo(typeId){return BREAK_TYPES.find(t=>t.id===typeId)||BREAK_TYPES[0];}

// ── STANDALONE MEETINGS ───────────────────────────────────────────────────────
const MEETINGS_KEY="tpa_meetings";
function loadMeetings(){try{const v=localStorage.getItem(MEETINGS_KEY);return v?JSON.parse(v):{};}catch{return{};}}
function saveMeetingsToStorage(m){localStorage.setItem(MEETINGS_KEY,JSON.stringify(m));}
// meetings stored as { [iso_date]: [ {id, title, startTime, endTime, notes, location} ] }
function getMeetingsForDate(meetings, iso){return(meetings[iso]||[]).slice().sort((a,b)=>timeToMins(a.startTime)-timeToMins(b.startTime));}
function allUpcomingMeetings(meetings){
  const today=todayISO();
  const entries=[];
  Object.entries(meetings).forEach(([date,list])=>{
    if(date<today)return;
    (list||[]).forEach(m=>entries.push({...m,date}));
  });
  return entries.sort((a,b)=>a.date.localeCompare(b.date)||timeToMins(a.startTime)-timeToMins(b.startTime));
}

// ── COVER LESSONS ─────────────────────────────────────────────────────────────
const COVERS_KEY="tpa_covers";
function loadCovers(){try{const v=localStorage.getItem(COVERS_KEY);return v?JSON.parse(v):{};}catch{return{};}}
function saveCoversToStorage(c){localStorage.setItem(COVERS_KEY,JSON.stringify(c));}
function getCoversForDate(covers,iso){return(covers[iso]||[]).slice().sort((a,b)=>timeToMins(a.startTime)-timeToMins(b.startTime));}
function allCovers(covers){
  const entries=[];
  Object.entries(covers).forEach(([date,list])=>{(list||[]).forEach(c=>entries.push({...c,date}));});
  return entries.sort((a,b)=>a.date.localeCompare(b.date)||timeToMins(a.startTime)-timeToMins(b.startTime));
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function TeacherPA(){
  const[tab,setTab]=useState("today");
  const[calendarView,setCalendarView]=useState("week");
  const[customTemplates,setCustomTemplates]=useState(()=>loadTemplates());
  const[units,setUnits]=useState(()=>loadUnits());
  const[importModal,setImportModal]=useState(null); // {entries, conflicts}
  const[showOnboarding,setShowOnboarding]=useState(()=>!localStorage.getItem(ONBOARDING_KEY));
  const[meetings,setMeetings]=useState(()=>loadMeetings());
  const[meetingModal,setMeetingModal]=useState(null); // {date, meeting?}
  const[covers,setCovers]=useState(()=>loadCovers());
  const[coverModal,setCoverModal]=useState(null); // {date, period, cover?}
  const[structure,setStructure]=useState(()=>load(KEYS.structure,DEFAULT_STRUCTURE));
  const[timetable,setTimetable]=useState(()=>load(KEYS.timetable,{}));
  const[notes,setNotes]=useState(()=>load(KEYS.notes,{}));
  const[colorMap,setColorMap]=useState(()=>load(KEYS.colors,{}));
  const[classColors,setClassColors]=useState(()=>load(KEYS.classColors,{}));
  const[subjectColors,setSubjectColors]=useState(()=>load(KEYS.subjectColors,{}));
  const[roomColors,setRoomColors]=useState(()=>load(KEYS.roomColors,{}));
  const[todayDay,setTodayDay]=useState(()=>load(KEYS.today,1));
  const[settings,setSettings]=useState(()=>load(KEYS.settings,DEFAULT_SETTINGS));
  const[schoolData,setSchoolData]=useState(()=>load(KEYS.schoolData,DEFAULT_SCHOOL));
  const[clock,setClock]=useState(nowStr());
  const[navStack,setNavStack]=useState([]);
  const[page,setPage]=useState(null);
  const[floatingLesson,setFloatingLesson]=useState(null);
  const[floatingBreak,setFloatingBreak]=useState(null); // {key, period, dayNum}
  const[floatingSlot,setFloatingSlot]=useState(null);   // {key, period, dayNum}
  const[showWeekendSchedule,setShowWeekendSchedule]=useState(false);
  const alarmFired=useRef(false);

  useEffect(()=>{const i=setInterval(()=>setClock(nowStr()),10000);return()=>clearInterval(i);},[]);
  useEffect(()=>{save(KEYS.structure,structure);},[structure]);
  useEffect(()=>{saveTemplates(customTemplates);},[customTemplates]);
  useEffect(()=>{saveUnitsToStorage(units);},[units]);
  useEffect(()=>{saveMeetingsToStorage(meetings);},[meetings]);
  useEffect(()=>{saveCoversToStorage(covers);},[covers]);
  useEffect(()=>{save(KEYS.timetable,timetable);},[timetable]);
  useEffect(()=>{save(KEYS.notes,notes);},[notes]);
  useEffect(()=>{save(KEYS.colors,colorMap);},[colorMap]);
  useEffect(()=>{save(KEYS.classColors,classColors);},[classColors]);
  useEffect(()=>{save(KEYS.subjectColors,subjectColors);},[subjectColors]);
  useEffect(()=>{save(KEYS.roomColors,roomColors);},[roomColors]);
  useEffect(()=>{save(KEYS.today,todayDay);},[todayDay]);
  useEffect(()=>{save(KEYS.settings,settings);},[settings]);
  useEffect(()=>{save(KEYS.schoolData,schoolData);},[schoolData]);

  const now=nowMins();
  const isSchoolDay=(()=>{const dow=new Date().getDay();return dow>=1&&dow<=5;})();
  const currentPeriod=isSchoolDay?structure.periods.find(p=>p.type==="lesson"&&timeToMins(p.start)<=now&&now<timeToMins(p.end)):null;
  const currentLesson=currentPeriod?timetable[`d${todayDay}_${currentPeriod.id}`]||null:null;
  const minsLeft=currentPeriod?timeToMins(currentPeriod.end)-now:null;
  const nextPeriod=isSchoolDay&&!currentPeriod?structure.periods.find(p=>p.type==="lesson"&&timeToMins(p.start)>now):null;

  // Ambient background — shifts with countdown status
  const ambientBg=(()=>{
    if(!currentPeriod||minsLeft===null)return null; // no lesson → normal bg
    const isDark=settings.darkMode;
    const isAmber=minsLeft<=settings.warn1Mins&&minsLeft>settings.warn2Mins;
    const isRed=minsLeft<=settings.warn2Mins;
    if(isRed)return isDark?"#2d0a0a":"#fff0f0";
    if(isAmber)return isDark?"#2d1a00":"#fff8f0";
    return isDark?"#0a2010":"#f0fff4"; // green
  })();
  const nextLesson=nextPeriod?timetable[`d${todayDay}_${nextPeriod.id}`]||null:null;
  const minsUntilNext=nextPeriod?timeToMins(nextPeriod.start)-now:null;

  useEffect(()=>{
    if(!settings.alarmEnabled||!currentPeriod||minsLeft===null){alarmFired.current=false;return;}
    if(minsLeft<=settings.alarmMins&&!alarmFired.current){
      alarmFired.current=true;
      playAlarm(settings.alarmSound||"handbell", settings.alarmVolume??0.6);
    }
  },[minsLeft,settings.alarmEnabled,settings.alarmMins,settings.alarmSound,settings.alarmVolume,currentPeriod]);

  // Class colour: explicit classColor, else auto-assign from palette
  const getClassColor=useCallback((lesson)=>{
    if(!lesson?.className)return"#94a3b8";
    if(classColors[lesson.className])return classColors[lesson.className];
    // Auto-assign a stable colour based on class name
    const allClasses=[...new Set(Object.values(timetable).map(l=>l?.className).filter(Boolean))].sort();
    const idx=allClasses.indexOf(lesson.className)%SUBJECT_COLORS.length;
    return SUBJECT_COLORS[Math.max(0,idx)];
  },[classColors,timetable]);

  // Subject colour: explicit subjectColor, else auto-assign from palette
  const getSubjectColor=useCallback((lesson)=>{
    if(!lesson?.subject)return"#94a3b8";
    if(subjectColors[lesson.subject])return subjectColors[lesson.subject];
    const allSubjects=[...new Set(Object.values(timetable).map(l=>l?.subject).filter(Boolean))].sort();
    const idx=allSubjects.indexOf(lesson.subject)%SUBJECT_COLORS.length;
    return SUBJECT_COLORS[Math.max(0,idx)];
  },[subjectColors,timetable]);

  // Room colour: explicit roomColor, else default grey
  const getRoomColor=useCallback((lesson)=>{
    if(!lesson?.room)return"#94a3b8";
    if(roomColors[lesson.room])return roomColors[lesson.room];
    return"#94a3b8";
  },[roomColors]);

  // Legacy helper used for border/background accent — uses class colour
  const getLessonColor=useCallback((lesson)=>getClassColor(lesson),[getClassColor]);

  const fs={small:0.9,medium:1,large:1.15}[settings.fontSize]||1;
  const dm=settings.darkMode;
  const T={bg:dm?"#0f172a":"#f1f5f9",surface:dm?"#1e293b":"#ffffff",surface2:dm?"#334155":"#f8fafc",border:dm?"#334155":"#e2e8f0",text:dm?"#f1f5f9":"#1e293b",textSub:dm?"#94a3b8":"#64748b",textHint:dm?"#475569":"#94a3b8",primary:"#1e3a5f",accent:"#4F86C6"};

  const schoolReady=schoolData.saved&&schoolData.termStart&&schoolData.termEnd;
  const dl=structure.dayLabels||[];
  const dayLabel=i=>dl[i]||`Day ${i+1}`;
  const push=screen=>setNavStack(s=>[...s,screen]);
  const pop=()=>setNavStack(s=>s.slice(0,-1));
  const currentScreen=navStack[navStack.length-1];
  const classes=getClasses(timetable,structure);
  const openFloating=(key,period,lesson)=>setFloatingLesson({key,period,lesson});
  const openBreak=(key,period,dayNum,scheduleDate)=>setFloatingBreak({key,period,dayNum,scheduleDate});
  const openSlot=(key,period,dayNum,scheduleDate)=>setFloatingSlot({key,period,dayNum,scheduleDate});
  const closeSlot=()=>setFloatingSlot(null);
  const closeBreak=()=>setFloatingBreak(null);
  const closeFloating=()=>setFloatingLesson(null);

  const sharedProps={structure,timetable,setTimetable,notes,setNotes,settings,schoolData,setSchoolData,setStructure,setSettings,classColors,setClassColors,subjectColors,setSubjectColors,roomColors,setRoomColors,colorMap,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,push,pop,todayDay,setTodayDay,now,minsLeft,currentPeriod,currentLesson,clock,classes,openFloating,openBreak,openSlot,showWeekendSchedule,setShowWeekendSchedule,customTemplates,setCustomTemplates,units,setUnits,setImportModal,meetings,setMeetings,setMeetingModal,covers,setCovers,setCoverModal,showOnboarding,setShowOnboarding};

  if(!schoolReady&&!currentScreen&&page===null)return<Shell T={T} fs={fs}><Welcome T={T} fs={fs} name={settings.teacherName} onSetup={()=>setPage("school")}/></Shell>;
  if(page==="general")return<Shell T={T} fs={fs}><GeneralSetup {...sharedProps} onSave={s=>{setSettings(s);setPage(null);}} onOpenSchool={()=>setPage("school")} onBack={()=>setPage(null)}/></Shell>;
  if(page==="school")return<Shell T={T} fs={fs}><SchoolSetup {...sharedProps} onSaveStructure={setStructure} onSaveSchoolData={setSchoolData} onBack={()=>setPage("general")} setNotes={setNotes} setTimetable={setTimetable} setSettings={setSettings}/></Shell>;

  if(currentScreen?.name==="planPage")return<Shell T={T} fs={fs}><PlanPage {...sharedProps} lessonKey={currentScreen.key} period={currentScreen.period} lesson={currentScreen.lesson}/></Shell>;
  if(currentScreen?.name==="hwPage")return<Shell T={T} fs={fs}><HWPage {...sharedProps} lessonKey={currentScreen.key} period={currentScreen.period} lesson={currentScreen.lesson}/></Shell>;
  if(currentScreen?.name==="editTimetable")return<Shell T={T} fs={fs}><EditTimetable {...sharedProps} openBreak={openBreak}/></Shell>;
  if(currentScreen?.name==="classPlanning")return<Shell T={T} fs={fs}><ClassPlanningPage {...sharedProps} classInfo={currentScreen.classInfo}/></Shell>;
  if(currentScreen?.name==="classHWRecord")return<Shell T={T} fs={fs}><ClassHWRecord {...sharedProps} classInfo={currentScreen.classInfo}/></Shell>;
  if(currentScreen?.name==="templateBank")return<Shell T={T} fs={fs}><TemplateBank {...sharedProps}/></Shell>;
  if(currentScreen?.name==="unitOverview")return<Shell T={T} fs={fs}><UnitOverviewPage {...sharedProps} unit={currentScreen.unit} classInfo={currentScreen.classInfo}/></Shell>;
  if(currentScreen?.name==="sowOverview"){const liveClassInfo=classes.find(c=>c.className===currentScreen.classInfo?.className)||currentScreen.classInfo;return<Shell T={T} fs={fs}><SchemePage {...sharedProps} classInfo={liveClassInfo}/></Shell>;}
  if(currentScreen?.name==="unitEditor")return<Shell T={T} fs={fs}><UnitEditorPage {...sharedProps} unit={currentScreen.unit} classInfo={currentScreen.classInfo} schoolData={schoolData} structure={structure} onSave={(u)=>{setUnits(p=>{const i=p.findIndex(x=>x.id===u.id);if(i>=0){const n=[...p];n[i]=u;return n;}return[...p,u];});pop();}}/></Shell>;
  if(currentScreen?.name==="templateEditor")return<Shell T={T} fs={fs}><TemplateEditor {...sharedProps} template={currentScreen.template} onSave={(t)=>{setCustomTemplates(p=>{const existing=p.findIndex(x=>x.id===t.id);if(existing>=0){const n=[...p];n[existing]=t;return n;}return[...p,t];});pop();}}/></Shell>;

  return(<>
    <Shell T={T} fs={fs} bg={ambientBg}>
      <div style={{background:T.primary,color:"#fff",padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:"0 2px 8px rgba(0,0,0,0.2)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          {<img src={settings.teacherPhoto||DEFAULT_TEACHER_IMAGE} alt="" style={{width:42,height:42,borderRadius:"50%",objectFit:"cover"}}/>}
          <div><div style={{fontWeight:800,fontSize:17*fs,letterSpacing:"-0.5px"}}>TeacherPA</div>{settings.teacherName&&<div style={{fontSize:11*fs,opacity:0.75}}>{settings.teacherName}</div>}</div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{textAlign:"right"}}><div style={{fontSize:13*fs,fontWeight:700,color:"rgba(255,255,255,0.95)"}}>{todayDisplay()}</div><div style={{fontSize:11*fs,color:"rgba(255,255,255,0.6)"}}>{clock}</div></div>
          <button style={{background:"none",border:"none",fontSize:20,cursor:"pointer",padding:4}} onClick={()=>setPage("general")}>⚙️</button>
        </div>
      </div>

      {currentPeriod
        ?<Banner period={currentPeriod} lesson={currentLesson} mins={minsLeft} getLessonColor={getLessonColor} getClassColor={getClassColor} getSubjectColor={getSubjectColor} settings={settings} T={T} fs={fs} onTap={()=>openFloating(`d${todayDay}_${currentPeriod.id}`,currentPeriod,currentLesson)}/>
        :nextPeriod&&<NextLessonCard period={nextPeriod} lesson={nextLesson} minsUntil={minsUntilNext} T={T} fs={fs} onTap={()=>openFloating(`d${todayDay}_${nextPeriod.id}`,nextPeriod,nextLesson)}/>
      }

      <div style={{display:"flex",background:T.surface,borderBottom:`1px solid ${T.border}`,margin:"12px 12px 0",borderRadius:"12px 12px 0 0",overflow:"hidden"}}>
        {[
          {id:"today",label:"Today",icon:(active)=>(
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="4.5" fill={active?"#FFD93D":"currentColor"} stroke={active?"#F4A900":"currentColor"} strokeWidth="1.2"/>
              <g stroke={active?"#F4A900":"currentColor"} strokeWidth="1.6" strokeLinecap="round">
                <line x1="12" y1="2.5" x2="12" y2="4.5"/>
                <line x1="12" y1="19.5" x2="12" y2="21.5"/>
                <line x1="2.5" y1="12" x2="4.5" y2="12"/>
                <line x1="19.5" y1="12" x2="21.5" y2="12"/>
                <line x1="5.3" y1="5.3" x2="6.7" y2="6.7"/>
                <line x1="17.3" y1="17.3" x2="18.7" y2="18.7"/>
                <line x1="18.7" y1="5.3" x2="17.3" y2="6.7"/>
                <line x1="6.7" y1="17.3" x2="5.3" y2="18.7"/>
              </g>
            </svg>
          )},
          {id:"timetable",label:"Timetable",icon:(active)=>(
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.5" fill={active?"#e8f0fe":"none"}/>
              <line x1="2.5" y1="8" x2="21.5" y2="8" stroke="currentColor" strokeWidth="1.4"/>
              <line x1="9" y1="8" x2="9" y2="21.5" stroke="currentColor" strokeWidth="1.4"/>
              <line x1="16" y1="8" x2="16" y2="21.5" stroke="currentColor" strokeWidth="1.4"/>
              <line x1="2.5" y1="14" x2="21.5" y2="14" stroke="currentColor" strokeWidth="1.4"/>
              <rect x="4" y="4" width="4" height="3" rx="0.8" fill={active?"#4F86C6":"currentColor"} opacity={active?1:0.5}/>
              <rect x="10" y="4" width="4" height="3" rx="0.8" fill={active?"#4F86C6":"currentColor"} opacity={active?1:0.5}/>
              <rect x="17" y="4" width="4" height="3" rx="0.8" fill={active?"#4F86C6":"currentColor"} opacity={active?1:0.5}/>
            </svg>
          )},
          {id:"planning",label:"Planning",icon:(active)=>(
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="3" width="13" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" fill={active?"#f0fdf4":"none"}/>
              <line x1="7.5" y1="8" x2="13.5" y2="8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="7.5" y1="11.5" x2="13.5" y2="11.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="7.5" y1="15" x2="11" y2="15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M15 16.5 L19.5 12 L21 13.5 L16.5 18 L14.5 18.5 Z" fill={active?"#16a34a":"currentColor"} opacity={active?1:0.75}/>
              <path d="M19.5 12 L21 10.5 L22.5 12 L21 13.5 Z" fill={active?"#16a34a":"currentColor"} opacity={active?1:0.75}/>
            </svg>
          )},
          {id:"calendar",label:"Calendar",icon:(active)=>(
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2.5" y="4" width="19" height="17.5" rx="2.5" stroke="currentColor" strokeWidth="1.5" fill={active?"#fff8f0":"none"}/>
              <line x1="2.5" y1="10" x2="21.5" y2="10" stroke="currentColor" strokeWidth="1.4"/>
              <line x1="7.5" y1="2.5" x2="7.5" y2="6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              <line x1="16.5" y1="2.5" x2="16.5" y2="6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              <rect x="6" y="13" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
              <rect x="10.5" y="13" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
              <rect x="15" y="13" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
              <rect x="6" y="17" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
              <rect x="10.5" y="17" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
            </svg>
          )},
        ].map(t=>(
          <button key={t.id} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",padding:"10px 4px",background:"none",border:"none",cursor:"pointer",borderBottom:tab===t.id?`3px solid ${T.accent}`:"3px solid transparent",color:tab===t.id?T.accent:T.textSub}} onClick={()=>{
  setTab(t.id);
  if(t.id==="today"){
    const dow=new Date().getDay();
    const isWE=dow===0||dow===6;
    if(isWE){
      setShowWeekendSchedule(false);
    } else {
      // Auto-reset to real today's cycle day (1=Mon ... 5=Fri)
      const realCycleDay=dow; // Mon=1,Tue=2,Wed=3,Thu=4,Fri=5
      setTodayDay(realCycleDay);
    }
  }
}}>
            <span style={{display:"flex",alignItems:"center",justifyContent:"center",width:24,height:24}}>{t.icon(tab===t.id)}</span>
            <span style={{fontSize:11*fs,fontWeight:600,marginTop:2}}>{t.label}</span>
          </button>
        ))}
      </div>

      <div style={{flex:1,background:T.surface,margin:"0 12px 12px",borderRadius:"0 0 12px 12px",overflowY:"auto"}}>
        {tab==="today"&&<TodayView {...sharedProps} onOpenLesson={openFloating} openBreak={openBreak} openSlot={openSlot} covers={covers} setCoverModal={setCoverModal} setTab={setTab} setCalendarView={setCalendarView}/>}
        {tab==="timetable"&&<TimetableView {...sharedProps} onOpenLesson={openFloating} onEditTimetable={()=>push({name:"editTimetable"})} openBreak={openBreak}/>}
        {tab==="planning"&&<PlanningTab {...sharedProps} onOpenClass={classInfo=>push({name:"classPlanning",classInfo})} onOpenHW={classInfo=>push({name:"classHWRecord",classInfo})}/>}
        {tab==="calendar"&&<CalendarTab {...sharedProps} onOpenLesson={openFloating} meetings={meetings} setMeetings={setMeetings} setMeetingModal={setMeetingModal} covers={covers} setCovers={setCovers} setCoverModal={setCoverModal} settings={settings} calendarView={calendarView} setCalendarView={setCalendarView}/>}
      </div>

      {floatingSlot&&<FloatingSlotCard
        key={floatingSlot.key}
        slotKey={floatingSlot.key}
        period={floatingSlot.period}
        dayNum={floatingSlot.dayNum}
        existingNote={notes[floatingSlot.key]||null}
        scheduleDate={floatingSlot.scheduleDate||null}
        setCoverModal={setCoverModal}
        setMeetingModal={setMeetingModal}
        T={T} fs={fs}
        onSave={(note)=>{setNotes(p=>({...p,[floatingSlot.key]:note}));closeSlot();}}
        onClose={closeSlot}
      />}
      {floatingBreak&&<FloatingBreakCard
        key={floatingBreak.key}
        breakKey={floatingBreak.key}
        period={floatingBreak.period}
        dayNum={floatingBreak.dayNum}
        existingNote={notes[floatingBreak.key]||null}
        scheduleDate={floatingBreak.scheduleDate||null}
        setMeetingModal={setMeetingModal}
        schoolData={schoolData}
        structure={structure}
        T={T} fs={fs}
        onSave={(note,extraKeys)=>{
          setNotes(p=>{
            const next={...p,[floatingBreak.key]:note};
            if(note&&extraKeys){extraKeys.forEach(k=>{next[k]=note;});}
            return next;
          });
          closeBreak();
        }}
        onClose={closeBreak}
      />}
      {floatingLesson&&<FloatingLessonCard lessonKey={floatingLesson.key} period={floatingLesson.period} lesson={floatingLesson.lesson} notes={notes} settings={settings} T={T} fs={fs} getLessonColor={getLessonColor} getClassColor={getClassColor} getSubjectColor={getSubjectColor} getRoomColor={getRoomColor} minsLeft={minsLeft} currentPeriod={currentPeriod} onClose={closeFloating} onPlan={()=>{closeFloating();push({name:"planPage",key:floatingLesson.key,period:floatingLesson.period,lesson:floatingLesson.lesson});}} onHomework={()=>{closeFloating();push({name:"hwPage",key:floatingLesson.key,period:floatingLesson.period,lesson:floatingLesson.lesson});}}/>}
    </Shell>
    {importModal&&<ImportModal
      entries={importModal.entries}
      notes={notes}
      setNotes={setNotes}
      structure={structure}
      timetable={timetable}
      customTemplates={customTemplates}
      T={T} fs={fs}
      onClose={()=>setImportModal(null)}
    />}
    {meetingModal&&<MeetingModal
      date={meetingModal.date}
      meeting={meetingModal.meeting||null}
      meetings={meetings}
      setMeetings={setMeetings}
      schoolData={schoolData}
      T={T} fs={fs}
      onClose={()=>setMeetingModal(null)}
    />}
    {coverModal&&<CoverModal
      date={coverModal.date}
      period={coverModal.period||null}
      cover={coverModal.cover||null}
      covers={covers}
      setCovers={setCovers}
      T={T} fs={fs}
      onClose={()=>setCoverModal(null)}
    />}
  </>);
}

function Shell({T,fs,children,bg}){return<div style={{fontFamily:"'Nunito','Segoe UI',sans-serif",background:bg||T.bg,minHeight:"100vh",maxWidth:480,margin:"0 auto",display:"flex",flexDirection:"column",color:T.text,fontSize:14*fs,transition:"background 0.6s ease"}}>{children}</div>;}
function Welcome({T,fs,name,onSetup}){
  const features=[
    {icon:"☀️",title:"Today View",desc:"Your full day at a glance — live lesson countdown, planning status, meetings and breaks all in one timeline."},
    {icon:"📊",title:"Timetable",desc:"View and edit your full cycle timetable across all classes, subjects and rooms."},
    {icon:"📝",title:"Lesson Planning",desc:"Plan every lesson with objectives, starters, materials and differentiation. Traffic light status shows what's ready at a glance."},
    {icon:"📆",title:"Calendar",desc:"Week and month views showing your lessons, meetings and cover lessons. Colour-coded dots for instant overview."},
    {icon:"👥",title:"Meetings",desc:"Log and track all your meetings with recurrence options — before school, after school, anytime."},
    {icon:"🔄",title:"Cover Lessons",desc:"Record cover lessons you've taken with a full history. Generate a one-tap cover sheet when you're absent."},
    {icon:"📋",title:"Cover Sheet",desc:"One tap generates a printable cover sheet with your full day's schedule, objectives and work set — share via WhatsApp or email."},
    {icon:"📚",title:"Schemes of Work",desc:"Build units and schemes of work linked to your lesson plans, with overview printing."},
  ];
  const[page,setPage]=React.useState(0);
  const perPage=3;
  const totalPages=Math.ceil(features.length/perPage);
  const visible=features.slice(page*perPage,(page+1)*perPage);

  return<div style={{flex:1,display:"flex",flexDirection:"column",overflowY:"auto",fontFamily:"'Nunito','Segoe UI',sans-serif"}}>
    {/* Hero */}
    <div style={{background:"linear-gradient(135deg,#1e3a5f 0%,#2d5a8e 100%)",padding:"40px 28px 28px",textAlign:"center",color:"white"}}>
      <div style={{fontSize:52,marginBottom:12}}>📚</div>
      <div style={{fontSize:26*fs,fontWeight:800,marginBottom:6}}>TeacherPA</div>
      <div style={{fontSize:14,opacity:0.85,lineHeight:1.5,maxWidth:300,margin:"0 auto"}}>
        Your personal teaching assistant — plan smarter, stress less.
      </div>
      {name&&<div style={{marginTop:10,fontSize:13,opacity:0.75}}>Hello, {name}!</div>}
    </div>

    {/* Feature cards */}
    <div style={{padding:"20px 16px 8px"}}>
      <div style={{fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",marginBottom:12,textAlign:"center"}}>What TeacherPA can do</div>
      {visible.map((f,i)=>(
        <div key={i} style={{display:"flex",gap:12,padding:"12px 14px",background:T.surface,borderRadius:12,marginBottom:8,border:`1px solid ${T.border}`,alignItems:"flex-start"}}>
          <div style={{fontSize:24,flexShrink:0,width:36,textAlign:"center"}}>{f.icon}</div>
          <div>
            <div style={{fontWeight:800,fontSize:14,color:T.text,marginBottom:2}}>{f.title}</div>
            <div style={{fontSize:12,color:T.textSub,lineHeight:1.5}}>{f.desc}</div>
          </div>
        </div>
      ))}

      {/* Page dots */}
      {totalPages>1&&<div style={{display:"flex",justifyContent:"center",gap:6,margin:"8px 0 12px"}}>
        {Array.from({length:totalPages},(_,i)=>(
          <div key={i} onClick={()=>setPage(i)} style={{width:i===page?20:7,height:7,borderRadius:4,background:i===page?"#1e3a5f":T.border,cursor:"pointer",transition:"all 0.2s"}}/>
        ))}
      </div>}

      {page<totalPages-1
        ?<button style={{...Btn(T.accent),width:"100%",marginBottom:8}} onClick={()=>setPage(p=>p+1)}>See more features →</button>
        :<button style={{...Btn("#1e3a5f"),width:"100%",marginBottom:8}} onClick={onSetup}>Get Started — Set Up My School →</button>
      }
      {page>0&&<button style={{width:"100%",padding:"10px",background:"none",border:`1px solid ${T.border}`,borderRadius:10,cursor:"pointer",color:T.textSub,fontSize:13,fontWeight:600,marginBottom:16}} onClick={()=>setPage(p=>p-1)}>← Back</button>}

      <div style={{textAlign:"center",fontSize:11,color:T.textHint,paddingBottom:24}}>
        🔒 All data stays on your device — no account needed, no cloud required.
      </div>
    </div>
  </div>;
}

function Banner({period,lesson,mins,getLessonColor,getClassColor,getSubjectColor,settings,T,fs,onTap}){
  const cc=getClassColor(lesson),sc=getSubjectColor(lesson);
  const color=cc;
  const isAmber=mins<=settings.warn1Mins&&mins>settings.warn2Mins,isRed=mins<=settings.warn2Mins;
  const tc=isRed?"#ef4444":isAmber?"#f97316":"#22c55e";
  const labelColor=lesson?.className?intensify(cc):T.textSub;
  return<div style={{background:T.surface,margin:"12px 12px 0",borderRadius:12,padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:"0 2px 8px rgba(0,0,0,0.08)",cursor:"pointer",borderLeft:`5px solid ${color}`}} onClick={onTap}>
    <div style={{flex:1}}>
      <div style={{fontSize:10,fontWeight:800,color:T.accent,letterSpacing:1,textTransform:"uppercase"}}>NOW · {period.label}</div>
      <div style={{fontSize:22*fs,fontWeight:800,color:labelColor,lineHeight:1.2}}>{lesson?.className||"No class assigned"}</div>
      <div style={{fontSize:13*fs,marginTop:3,color:T.textSub}}>{lesson?.subject&&<span style={{color:sc}}>{lesson.subject}</span>}{lesson?.room&&<span> · {lesson.room}</span>}<span> · {period.start}–{period.end}</span></div>
    </div>
    <div style={{textAlign:"center",marginLeft:12}}><div style={{fontSize:28*fs,fontWeight:800,color:tc,lineHeight:1}}>{minsToDisplay(mins)}</div><div style={{fontSize:11,color:T.textSub}}>left{settings.alarmEnabled?" 🔔":""}</div></div>
  </div>;
}

function NextLessonCard({period,lesson,minsUntil,T,fs,onTap}){
  if(!period)return null;
  return<div style={{background:T.surface,margin:"12px 12px 0",borderRadius:12,padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:"0 2px 4px rgba(0,0,0,0.05)",cursor:"pointer",borderLeft:"5px solid #94a3b8"}} onClick={onTap}>
    <div style={{flex:1}}>
      <div style={{fontSize:10,fontWeight:800,color:"#94a3b8",letterSpacing:1,textTransform:"uppercase"}}>NEXT · {period.label}</div>
      <div style={{fontSize:20*fs,fontWeight:800,color:"#475569",lineHeight:1.2}}>{lesson?.className||"No class assigned"}</div>
      <div style={{fontSize:13*fs,marginTop:3,color:"#94a3b8"}}>{lesson?.subject&&<span>{lesson.subject}</span>}{lesson?.room&&<span> · {lesson.room}</span>}<span> · {period.start}–{period.end}</span></div>
    </div>
    <div style={{textAlign:"center",marginLeft:12}}><div style={{fontSize:22*fs,fontWeight:800,color:"#64748b",lineHeight:1}}>{minsToDisplay(minsUntil)}</div><div style={{fontSize:11,color:"#94a3b8"}}>until start</div></div>
  </div>;
}

function FloatingLessonCard({lessonKey,period,lesson,notes,settings,T,fs,getLessonColor,getClassColor,getSubjectColor,getRoomColor,minsLeft,currentPeriod,onClose,onPlan,onHomework}){
  const note=notes[lessonKey]||{};
  const cc=getClassColor(lesson),sc=getSubjectColor(lesson),rc=getRoomColor(lesson);
  const isNow=currentPeriod&&lessonKey.includes(currentPeriod.id);
  const isAmber=isNow&&minsLeft<=settings.warn1Mins&&minsLeft>settings.warn2Mins;
  const isRed=isNow&&minsLeft<=settings.warn2Mins;
  const tc=isRed?"#ef4444":isAmber?"#f97316":"#22c55e";
  const labelColor=lesson?.className?intensify(cc):"#475569";
  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:500,padding:16}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:20,width:"100%",maxWidth:440,boxShadow:"0 8px 32px rgba(0,0,0,0.25)",overflow:"hidden"}}>
      <div style={{background:`${cc}20`,borderBottom:`3px solid ${cc}`,padding:"16px 20px",position:"relative"}}>
        <button style={{position:"absolute",top:12,right:12,background:T.surface2,border:"none",borderRadius:"50%",width:30,height:30,cursor:"pointer",fontSize:14,color:T.textSub,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={onClose}>✕</button>
        <div style={{fontSize:11,fontWeight:800,color:cc,letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>{period?.label} · {period?.start}–{period?.end}</div>
        <div style={{fontSize:24*fs,fontWeight:800,color:labelColor,lineHeight:1.2}}>{lesson?.className||"Empty slot"}</div>
        {lesson?.subject&&<div style={{fontSize:15,color:sc,fontWeight:700,marginTop:4}}>{lesson.subject}</div>}
        {lesson?.room&&<div style={{fontSize:13,color:rc,fontWeight:600,marginTop:2}}>📍 {lesson.room}</div>}
        {isNow&&minsLeft!==null&&<div style={{display:"flex",alignItems:"center",gap:8,marginTop:10}}><div style={{fontSize:22*fs,fontWeight:800,color:tc}}>{minsToDisplay(minsLeft)}</div><div style={{fontSize:12,color:T.textSub}}>remaining</div></div>}
      </div>
      {(note.objective||note.materials||note.starter)&&<div style={{padding:"12px 20px",borderBottom:`1px solid ${T.border}`}}>{note.objective&&<div style={{fontSize:13,color:T.textSub,marginBottom:3}}>🎯 {note.objective}</div>}{note.materials&&<div style={{fontSize:13,color:T.textSub,marginBottom:3}}>📦 {note.materials}</div>}{note.starter&&<div style={{fontSize:13,color:T.textSub}}>🚀 {note.starter}</div>}</div>}
      {note.homework&&<div style={{padding:"8px 20px",background:"#fffbeb",borderBottom:`1px solid #fde68a`}}><div style={{fontSize:12,fontWeight:800,color:"#92400e"}}>📝 HW: {note.homework.title}{note.homework.dueDate?` · Due ${formatDate(note.homework.dueDate)}`:""}</div></div>}
      <div style={{display:"flex"}}>
        <button style={{flex:1,padding:"14px 8px",background:"none",border:"none",cursor:"pointer",color:cc,fontWeight:800,fontSize:14*fs,borderRight:`1px solid ${T.border}`}} onClick={onPlan}>📋 Plan</button>
        <button style={{flex:1,padding:"14px 8px",background:"none",border:"none",cursor:"pointer",color:"#92400e",fontWeight:800,fontSize:14*fs}} onClick={onHomework}>📝 Homework</button>
      </div>
    </div>
  </div>;
}

// ── TODAY VIEW ────────────────────────────────────────────────────────────────
function TodayView({structure,timetable,notes,T,fs,dayLabel,todayDay,setTodayDay,now,getLessonColor,getClassColor,getSubjectColor,getRoomColor,onOpenLesson,openBreak,openSlot,schoolData,showWeekendSchedule,setShowWeekendSchedule,meetings,setMeetingModal,settings,classes,covers,setCoverModal,setTab,setCalendarView}){
  const today=todayISO();
  const todayDow=new Date().getDay(); // 0=Sun, 6=Sat
  const isWeekend=todayDow===0||todayDow===6;

  // Compute actual calendar date for the selected cycle day
  // Use empty holidays so holiday dates still appear (we show them as holiday screen)
  const cycleDates=schoolData?.termStart?getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,todayDay,[]):[];
  let scheduleDate=null;
  if(cycleDates.length>0){
    const future=cycleDates.filter(d=>d>=today);
    const past=cycleDates.filter(d=>d<today);
    scheduleDate=future.length>0?future[0]:past[past.length-1];
  }
  const isToday=scheduleDate===today;

  // Find next Monday for weekend button — include holidays so bank holiday Monday still shows
  const nextMonCycleDay=1;
  const monDates=schoolData?.termStart?getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,nextMonCycleDay,[]):[];
  const nextMonDate=monDates.find(d=>d>today)||null;

  // Real cycle day based on actual weekday (Mon=1...Fri=5)
  const realCycleDay=(!isWeekend)?todayDow:null; // null on weekends
  const isViewingWrongDay=!isWeekend&&realCycleDay!==null&&todayDay!==realCycleDay;

  // Weekend screen — showWeekendSchedule lifted to parent so nav button can reset it
  if(isWeekend&&!showWeekendSchedule){
    const greeting=todayDow===6?"Enjoy your Saturday 🌤":"Enjoy your Sunday 🌿";
    return<div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"32px 24px",textAlign:"center",minHeight:300}}>
      <div style={{fontSize:48,marginBottom:16}}>📚</div>
      <div style={{fontSize:22*fs,fontWeight:800,color:T.text,marginBottom:6}}>No school today</div>
      <div style={{fontSize:14*fs,color:T.textSub,marginBottom:32}}>{greeting}</div>
      {nextMonDate&&<button style={{padding:"13px 28px",background:T.primary,color:"white",border:"none",borderRadius:14,fontSize:14*fs,fontWeight:800,cursor:"pointer"}} onClick={()=>{setTodayDay(nextMonCycleDay);setShowWeekendSchedule(true);}}>
        View Monday's Schedule →
      </button>}

    </div>;
  }

  return<div style={{paddingBottom:16}}>
    {/* Wrong-day warning banner */}
    {isViewingWrongDay&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 16px",background:"#fef3c7",borderBottom:"1px solid #fde68a",cursor:"pointer"}} onClick={()=>setTodayDay(realCycleDay)}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:14}}>⚠️</span>
        <div style={{fontSize:12,fontWeight:700,color:"#92400e"}}>Viewing {dayLabel(todayDay-1)} — not today</div>
      </div>
      <div style={{fontSize:12,fontWeight:800,color:"#b45309",background:"#fde68a",padding:"3px 10px",borderRadius:20}}>Back to Today</div>
    </div>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 16px 4px"}}>
      <div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{fontSize:12*fs,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase"}}>Schedule</div>
          {!(()=>{if(!schoolData?.termStart)return false;const hr=(schoolData.holidays||[]).map(h=>({s:h.start,e:h.end||h.start}));return !scheduleDate||scheduleDate<schoolData.termStart||scheduleDate>schoolData.termEnd||hr.some(r=>scheduleDate>=r.s&&scheduleDate<=r.e);})()&&<div style={{fontSize:11,fontWeight:700,color:T.textHint,background:T.surface2,padding:"1px 7px",borderRadius:10,border:`1px solid ${T.border}`}}>{structure.periods.filter(p=>p.type==="lesson"&&timetable[`d${todayDay}_${p.id}`]?.className).length} lessons</div>}
        </div>
        {scheduleDate&&<div style={{fontSize:13*fs,fontWeight:isToday?800:600,color:isToday?T.accent:T.textSub,marginTop:1}}>
          {formatDate(scheduleDate)}{isToday&&<span style={{marginLeft:6,fontSize:10,fontWeight:800,background:T.accent,color:"white",padding:"1px 6px",borderRadius:8}}>Today</span>}
        </div>}
      </div>
      <DaySel todayDay={todayDay} cycleLength={structure.cycleLength} dayLabel={dayLabel} onChange={setTodayDay} T={T}/>
    </div>
    {(()=>{
      // Check if scheduleDate is a holiday or out of term
      if(scheduleDate&&schoolData?.termStart){
        const holidayRanges=(schoolData.holidays||[]).map(h=>({s:h.start,e:h.end||h.start}));
        const isOutOfTerm=scheduleDate<schoolData.termStart||scheduleDate>schoolData.termEnd;
        const holidayMatch=(schoolData.holidays||[]).find(h=>scheduleDate>=h.start&&scheduleDate<=(h.end||h.start));
        const isHoliday=!!holidayMatch||isOutOfTerm;
        if(isHoliday){
          return<div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"40px 24px",textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:12}}>🏖</div>
            <div style={{fontSize:20*fs,fontWeight:800,color:T.text,marginBottom:6}}>{isOutOfTerm?"Out of Term":holidayMatch?.label||"School Holiday"}</div>
            <div style={{fontSize:14,color:T.textHint}}>No school on this day</div>
          </div>;
        }
      }

      // Build a merged timeline: periods + standalone meetings + covers for scheduleDate
      const dayMeetings=scheduleDate?getMeetingsForDate(meetings,scheduleDate):[];
      const dayCoversForTimeline=scheduleDate?getCoversForDate(covers||{},scheduleDate):[];
      // We'll render meetings inline — flag which have been inserted to avoid duplication
      const insertedMeetingIds=new Set();
      const insertedCoverIds=new Set();

      return structure.periods.map((p,idx)=>{
      const prevPeriod=idx>0?structure.periods[idx-1]:null;
      const prevIsBreak=prevPeriod&&prevPeriod.type==="break";
      const isLunchBreak=prevIsBreak&&prevPeriod.label.toLowerCase().includes("lunch");
      const isBreakBreak=prevIsBreak&&!prevPeriod.label.toLowerCase().includes("lunch");
      // Find meetings/covers that start before this period
      const meetingsBefore=dayMeetings.filter(m=>!insertedMeetingIds.has(m.id)&&timeToMins(m.startTime)<timeToMins(p.start));
      meetingsBefore.forEach(m=>insertedMeetingIds.add(m.id));
      const coversBefore=dayCoversForTimeline.filter(c=>!insertedCoverIds.has(c.id)&&c.startTime&&timeToMins(c.startTime)<timeToMins(p.start));
      coversBefore.forEach(c=>insertedCoverIds.add(c.id));
      // Find meetings/covers after this period
      const meetingsAfter=idx===structure.periods.length-1?
        dayMeetings.filter(m=>!insertedMeetingIds.has(m.id))
        :dayMeetings.filter(m=>!insertedMeetingIds.has(m.id)&&timeToMins(m.startTime)>=timeToMins(p.end)&&timeToMins(m.startTime)<timeToMins(structure.periods[idx+1]?.start||"23:59"));
      meetingsAfter.forEach(m=>insertedMeetingIds.add(m.id));
      const coversAfter=idx===structure.periods.length-1?
        dayCoversForTimeline.filter(c=>!insertedCoverIds.has(c.id))
        :dayCoversForTimeline.filter(c=>!insertedCoverIds.has(c.id)&&(!c.startTime||timeToMins(c.startTime)>=timeToMins(p.end)&&timeToMins(c.startTime)<timeToMins(structure.periods[idx+1]?.start||"23:59")));
      coversAfter.forEach(c=>insertedCoverIds.add(c.id));

      const renderMeetingRow=(m)=>{
        const mNow=timeToMins(m.startTime)<=now&&now<timeToMins(m.endTime);
        return<div key={m.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",background:mNow?"#eff6ff":T.surface,borderLeft:"4px solid #4F86C6",borderBottom:`1px solid ${T.border}`,cursor:"pointer"}} onClick={()=>setMeetingModal({date:scheduleDate,meeting:m})}>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:13}}>👥</span>
              <div style={{fontWeight:700,fontSize:14,color:T.text}}>{m.title||"Meeting"}</div>
              {mNow&&<div style={{fontSize:9,fontWeight:800,background:"#4F86C6",color:"white",padding:"1px 6px",borderRadius:8}}>Now</div>}
            </div>
            {m.location&&<div style={{fontSize:12,color:"#4F86C6",marginTop:2,marginLeft:20}}>📍 {m.location}</div>}
            {m.notes&&<div style={{fontSize:11,color:T.textSub,marginTop:2,marginLeft:20,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:220}}>{m.notes}</div>}
          </div>
          <div style={{fontSize:12,fontWeight:700,color:"#4F86C6",textAlign:"right"}}>
            <div>{m.startTime}</div>
            <div style={{color:T.textHint}}>–{m.endTime}</div>
          </div>
        </div>;
      };

      const renderCoverRow=(c)=>{
        const cNow=timeToMins(c.startTime)<=now&&now<timeToMins(c.endTime);
        return<div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",background:cNow?"#fff7ed":T.surface,borderLeft:"4px solid #f97316",borderBottom:`1px solid ${T.border}`,cursor:"pointer"}} onClick={()=>setCoverModal&&setCoverModal({date:scheduleDate,period:null,cover:c})}>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:13}}>🔄</span>
              <div style={{fontWeight:700,fontSize:14,color:T.text}}>{c.className||"Cover"}{c.subject?` — ${c.subject}`:""}</div>
              {cNow&&<div style={{fontSize:9,fontWeight:800,background:"#f97316",color:"white",padding:"1px 6px",borderRadius:8}}>Now</div>}
            </div>
            {c.room&&<div style={{fontSize:12,color:"#f97316",marginTop:2,marginLeft:20}}>📍 {c.room}</div>}
            {c.notes&&<div style={{fontSize:11,color:T.textSub,marginTop:2,marginLeft:20,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:220}}>{c.notes}</div>}
          </div>
          <div style={{fontSize:12,fontWeight:700,color:"#f97316",textAlign:"right"}}>
            <div>{c.startTime}</div>
            <div style={{color:T.textHint}}>–{c.endTime}</div>
          </div>
        </div>;
      };

      return<React.Fragment key={p.id}>
        {meetingsBefore.map(renderMeetingRow)}
        {coversBefore.map(renderCoverRow)}
        {(()=>{
          if(p.type==="break"){
            const bKey=breakNoteKey(todayDay,p);
            const bNote=notes[bKey]||null;
            const isLunch=p.label.toLowerCase().includes("lunch");
            const bType=bNote?.type?breakTypeInfo(bNote.type):null;
            return<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 16px",background:isLunch?"#f0f4ff":T.surface2,borderLeft:`3px solid ${bType?bType.color:isLunch?"#4F86C6":"#94a3b8"}`,cursor:"pointer",borderBottom:`1px solid ${T.border}`,minHeight:32}} onClick={()=>openBreak(bKey,p,todayDay,scheduleDate)}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:12}}>{isLunch?"🍽":"☕"}</span>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:bType?bType.color:T.textHint}}>{p.label} <span style={{color:T.textHint,fontWeight:400}}>{p.start}–{p.end}</span></div>
                  {bNote?.note&&<div style={{fontSize:11,color:T.textSub,marginTop:1,fontStyle:"italic"}}>{bType&&<span style={{color:bType.color,fontWeight:700}}>{bType.icon} {bType.label} · </span>}{bNote.note}</div>}
                  {!bNote&&<div style={{fontSize:10,color:T.textHint}}>Tap to add note</div>}
                </div>
              </div>
            </div>;
          }
          // lesson/empty slot — same as before
          const key=`d${todayDay}_${p.id}`;
          const lesson=timetable[key]||null;
          const note=notes[`${key}_${scheduleDate}`]||notes[key]||{};
          const classColor=getClassColor(lesson);
          const roomColor=getRoomColor(lesson);
          const subjectColor=getSubjectColor(lesson);
          const isNow=timeToMins(p.start)<=now&&now<timeToMins(p.end);
          const isPast=now>timeToMins(p.end);
          const sKey=slotNoteKey(todayDay,p.id);
          const slotNote=notes[sKey]||null;
          const isCover=slotNote?.type==="cover";
          const slotColor=isCover?"#3b82f6":classColor;
          const slotBg=slotNote&&!lesson?"#eff6ff":"transparent";
          // If a cover from tpa_covers covers this time slot, skip the empty slot row
          const hasCoverForSlot=!lesson&&dayCoversForTimeline.some(c=>
            c.startTime&&timeToMins(c.startTime)>=timeToMins(p.start)&&timeToMins(c.startTime)<timeToMins(p.end)
            ||c.startTime&&timeToMins(c.startTime)<timeToMins(p.start)&&c.endTime&&timeToMins(c.endTime)>timeToMins(p.start)
          );
          if(hasCoverForSlot)return null;
          if(!lesson&&slotNote){
            return<div style={{display:"flex",justifyContent:"space-between",padding:"11px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:`4px solid ${slotColor}`,opacity:isPast?0.6:1,background:isNow?`${slotColor}12`:slotBg}} onClick={()=>openSlot(sKey,p,todayDay,scheduleDate)}>
              <div>
                <div style={{display:"flex",alignItems:"center",gap:6}}>
                  {isCover&&<div style={{fontSize:9,fontWeight:800,background:"#dc2626",color:"white",padding:"1px 5px",borderRadius:4}}>Cover</div>}
                  <div style={{fontWeight:700,fontSize:14,color:isCover?"#1d4ed8":T.text}}>{isCover?`${slotNote.coverClass||"Cover"}`:slotNote.label||p.label}</div>
                </div>
                {isCover&&slotNote.coverSubject&&<div style={{fontSize:12,color:"#3b82f6",marginTop:2}}>{slotNote.coverSubject}</div>}
                {isCover&&slotNote.coverRoom&&<div style={{fontSize:12,color:T.textSub,marginTop:1}}>📍 {slotNote.coverRoom}</div>}
                {!isCover&&slotNote.note&&<div style={{fontSize:11,color:T.textSub,marginTop:2,fontStyle:"italic"}}>{slotNote.note}</div>}
              </div>
              <div style={{fontSize:12*fs,fontWeight:700,color:T.textSub}}>{p.start}–{p.end}</div>
            </div>;
          }
          return<div style={{display:"flex",justifyContent:"space-between",padding:"11px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:`4px solid ${lesson?classColor:T.border}`,opacity:isPast?0.6:1,background:isNow?`${classColor}12`:lesson?`${classColor}06`:"transparent"}} onClick={()=>lesson?onOpenLesson(key,p,lesson):openSlot(sKey,p,todayDay,scheduleDate)}>
            <div style={{flex:1}}>
              <div style={{fontWeight:700,fontSize:14*fs,color:lesson?classColor:T.textHint,lineHeight:1.2}}>{lesson?.className||<span style={{fontStyle:"italic",fontWeight:400,fontSize:13}}>Empty slot — tap to add</span>}</div>
              {lesson?.subject&&<div style={{fontSize:12,color:subjectColor,fontWeight:600,marginTop:2}}>{lesson.subject}</div>}
              {lesson?.room&&<div style={{fontSize:12,color:roomColor,fontWeight:600,marginTop:2}}>📍 {lesson.room}</div>}
              {note?.objective&&<div style={{fontSize:11,color:T.textSub,marginTop:3,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:220}}>🎯 {note.objective}</div>}
            </div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,minWidth:60}}>
              <div style={{fontSize:12*fs,fontWeight:700,color:T.textSub}}>{p.start}–{p.end}</div>
              {lesson?.className&&<TrafficDot status={planStatus(note)} size={10}/>}
              {isNow&&<div style={{width:8,height:8,borderRadius:"50%",background:"#22c55e"}}/>}
              {note?.homework&&<div style={{background:"#fef3c7",color:"#d97706",fontSize:9,fontWeight:800,padding:"2px 5px",borderRadius:4}}>📝 HW</div>}
            </div>
          </div>;
        })()}
        {meetingsAfter.map(renderMeetingRow)}
        {coversAfter.map(renderCoverRow)}
      </React.Fragment>;
    });})()}

    {/* ── Action buttons — hidden on holidays ── */}
    {(()=>{
      const isHol=scheduleDate&&schoolData?.termStart&&(()=>{const hr=(schoolData.holidays||[]).map(h=>({s:h.start,e:h.end||h.start}));return scheduleDate<schoolData.termStart||scheduleDate>schoolData.termEnd||hr.some(r=>scheduleDate>=r.s&&scheduleDate<=r.e);})();
      const allC=Object.values(covers||{}).flat();
      const termCovers=allC.filter(c=>{if(!schoolData?.termStart||!schoolData?.termEnd)return true;return c.date>=schoolData.termStart&&c.date<=schoolData.termEnd;});
      const btnBase={padding:"10px 6px",borderRadius:10,cursor:"pointer",fontWeight:700,fontSize:12,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,minHeight:54,border:"1.5px dashed"};
      return<div style={{margin:"8px 16px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        {/* Top-left: Add Meeting */}
        <button style={{...btnBase,background:T.surface2,borderColor:T.border,color:"#4F86C6",opacity:isHol||!scheduleDate?0.3:1,pointerEvents:isHol||!scheduleDate?"none":"auto"}} onClick={()=>setMeetingModal({date:scheduleDate,meeting:null})}>
          <span style={{fontSize:16}}>👥</span>
          <span>Add Meeting</span>
        </button>
        {/* Top-right: Set Cover Sheet */}
        <button style={{...btnBase,background:"#fff7ed",borderColor:"#fdba74",color:"#c2410c",opacity:isHol||!scheduleDate?0.3:1,pointerEvents:isHol||!scheduleDate?"none":"auto"}} onClick={()=>openCoverSheet({structure,timetable,notes,todayDay,scheduleDate,meetings,settings,dayLabel})}>
          <span style={{fontSize:16}}>📋</span>
          <span>Set Cover</span>
        </button>
        {/* Bottom-left: Cover Record — always active */}
        <button style={{...btnBase,background:"#fff7ed",borderColor:"#fdba74",borderStyle:"solid",color:"#c2410c"}} onClick={()=>{if(setTab)setTab("calendar");if(setCalendarView)setCalendarView("cover");}}>
          <span style={{fontSize:16}}>🔄</span>
          <span>Cover Record</span>
          <span style={{fontSize:10,fontWeight:400,color:"#92400e"}}>{termCovers.length} this term</span>
        </button>
        {/* Bottom-right: Set AI Cover */}
        <button style={{...btnBase,background:"#faf5ff",borderColor:"#c4b5fd",color:"#6d28d9",opacity:isHol||!scheduleDate?0.3:1,pointerEvents:isHol||!scheduleDate?"none":"auto"}} onClick={()=>openAICoverSheet({structure,timetable,notes,todayDay,scheduleDate,meetings,settings,dayLabel,classes})}>
          <span style={{fontSize:16}}>✨</span>
          <span>Set AI Cover</span>
        </button>
      </div>;
    })()}

    {/* ── Upcoming meetings section ── */}
    {(()=>{
      const upcoming=allUpcomingMeetings(meetings);
      if(upcoming.length===0)return null;
      return<div style={{marginTop:16,paddingTop:12,borderTop:`1px solid ${T.border}`}}>
        <div style={{padding:"0 16px 8px",fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span>Upcoming Meetings</span>
          <span style={{fontSize:11,fontWeight:600,color:T.textHint,background:T.surface2,padding:"1px 8px",borderRadius:10,border:`1px solid ${T.border}`}}>{upcoming.length}</span>
        </div>
        {upcoming.map(m=>(
          <div key={`${m.date}_${m.id}`} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"10px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:"3px solid #4F86C6"}} onClick={()=>setMeetingModal({date:m.date,meeting:m})}>
            <div style={{flex:1}}>
              <div style={{fontWeight:700,fontSize:13,color:T.text}}>{m.title||"Meeting"}</div>
              <div style={{fontSize:11,color:T.textSub,marginTop:2}}>📅 {formatDate(m.date)} · {m.startTime}–{m.endTime}</div>
              {m.location&&<div style={{fontSize:11,color:"#4F86C6",marginTop:1}}>📍 {m.location}</div>}
            </div>
            <div style={{fontSize:11,color:T.textHint}}>›</div>
          </div>
        ))}
      </div>;
    })()}
  </div>;
}

// ── TIMETABLE VIEW ────────────────────────────────────────────────────────────
function TimetableView({structure,timetable,notes,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,onOpenLesson,onEditTimetable,openBreak}){
  const days=Array.from({length:structure.cycleLength},(_,i)=>i+1);
  return<div style={{paddingBottom:16}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px 8px"}}>
      <div style={{fontSize:12*fs,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase"}}>Timetable</div>
      <button style={{...OutBtn(T),fontSize:12}} onClick={onEditTimetable}>✏️ Edit</button>
    </div>
    <div style={{overflowX:"auto"}}>
      <table style={{borderCollapse:"collapse",tableLayout:"fixed",width:"100%",fontSize:11}}>
        <colgroup><col style={{width:50}}/>{days.map(d=><col key={d} style={{width:`${Math.floor((100-13)/structure.cycleLength)}%`}}/>)}</colgroup>
        <thead><tr>
          <th style={{padding:"6px 4px",background:T.surface2,fontWeight:700,color:T.textSub,textAlign:"left",borderBottom:`2px solid ${T.border}`,fontSize:10}}></th>
          {days.map(d=><th key={d} style={{padding:"6px 3px",background:T.surface2,fontWeight:700,color:T.textSub,textAlign:"center",borderBottom:`2px solid ${T.border}`,fontSize:10,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{dayLabel(d-1)}</th>)}
        </tr></thead>
        <tbody>{structure.periods.map(p=>{
          if(p.type==="break"){
            const isLunch=p.label.toLowerCase().includes("lunch");
            const bColor=isLunch?"#4F86C6":"#94a3b8";
            const bgBase=isLunch?"#e8eeff":"#f1f5f9";
            return<tr key={p.id}>
              <td style={{padding:"3px 4px",background:bgBase,borderBottom:`1px solid ${T.border}`,fontSize:9,fontWeight:700,color:bColor,whiteSpace:"nowrap"}}>
                <div>{isLunch?"🍽":"☕"}</div>
                <div style={{color:T.textHint,fontWeight:400,fontSize:8}}>{p.start}</div>
              </td>
              {days.map(d=>{
                const bKey=breakNoteKey(d,p);
                const bNote=notes[bKey]||null;
                const bType=bNote?.type?breakTypeInfo(bNote.type):null;
                return<td key={d} style={{padding:"2px 3px",background:bNote?`${bType?.color||bColor}18`:bgBase,borderBottom:`1px solid ${T.border}`,textAlign:"center",cursor:"pointer",borderTop:`1px solid ${bNote?bType?.color||bColor:T.border}`}} onClick={()=>openBreak(bKey,p,d)}>
                  {bNote
                    ?<div style={{fontSize:8,fontWeight:700,color:bType?.color||bColor,lineHeight:1.3}}>{bType?.icon}<div style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:60,margin:"0 auto",fontSize:7}}>{bNote.note||bType?.label}</div></div>
                    :<div style={{fontSize:10,color:T.textHint,fontWeight:300}}>·</div>
                  }
                </td>;
              })}
            </tr>;
          }
          return<tr key={p.id}>
            <td style={{padding:"6px 4px",background:T.surface2,borderBottom:`1px solid ${T.border}`,fontSize:10}}><div style={{fontWeight:700,color:T.textSub,whiteSpace:"nowrap",overflow:"hidden"}}>{p.label.replace("Period ","P")}</div><div style={{color:T.textHint,fontSize:9,marginTop:1}}>{p.start}</div></td>
            {days.map(d=>{const key=`d${d}_${p.id}`,lesson=timetable[key];
              const cc=getClassColor(lesson),sc=getSubjectColor(lesson),rc=getRoomColor(lesson);
              const lc=lesson?.className?intensify(cc):T.textHint;
              return<td key={d} style={{padding:"5px 3px",borderBottom:`1px solid ${T.border}`,textAlign:"center",cursor:lesson?"pointer":"default",background:lesson?`${cc}18`:T.surface,borderTop:lesson?`2px solid ${cc}`:`2px solid ${T.border}`,overflow:"hidden"}} onClick={()=>lesson&&onOpenLesson(key,p,lesson)}>
                {lesson?(<><div style={{fontWeight:800,color:lc,fontSize:12,lineHeight:1.2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.className}</div>{lesson.subject&&<div style={{fontSize:9,color:sc,fontWeight:600,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.subject}</div>}{lesson.room&&<div style={{fontSize:8,color:rc,fontWeight:600,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.room}</div>}</>):<div style={{color:T.textHint,fontSize:14,fontWeight:300}}>·</div>}
              </td>;
            })}
          </tr>;
        })}</tbody>
      </table>
    </div>
  </div>;
}

// ── EDIT TIMETABLE with long-press copy/move ──────────────────────────────────
function EditTimetable({structure,timetable,setTimetable,notes,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,classColors,setClassColors,subjectColors,setSubjectColors,roomColors,setRoomColors,openBreak,pop}){
  const[editingCell,setEditingCell]=useState(null);
  const[copyMove,setCopyMove]=useState(null); // {lesson, fromKey, fromDay, fromPeriodId}
  const longPressTimer=useRef(null);
  const days=Array.from({length:structure.cycleLength},(_,i)=>i+1);

  const handlePressStart=(d,p,lesson,key)=>{
    if(!lesson)return;
    longPressTimer.current=setTimeout(()=>{
      setCopyMove({lesson,fromKey:key,fromDay:d,fromPeriodId:p.id});
    },600);
  };
  const handlePressEnd=()=>{ if(longPressTimer.current){clearTimeout(longPressTimer.current);longPressTimer.current=null;} };

  const handleCellClick=(d,p,lesson)=>{
    if(copyMove)return; // ignore taps while copy/move active
    setEditingCell({dayNum:d,periodId:p.id,current:lesson||null});
  };

  const handleCopyMoveTo=(toDay,toPeriodId,mode)=>{
    const toKey=`d${toDay}_${toPeriodId}`;
    if(mode==="copy"){
      setTimetable(prev=>({...prev,[toKey]:{...copyMove.lesson}}));
    } else {
      setTimetable(prev=>{const n={...prev};n[toKey]={...copyMove.lesson};delete n[copyMove.fromKey];return n;});
    }
    setCopyMove(null);
  };

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <PageHeader title="Edit Timetable" T={T} onBack={()=>{setCopyMove(null);pop();}}/>
    {copyMove&&<div style={{background:"#fef3c7",padding:"10px 16px",borderBottom:"1px solid #fde68a",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{fontSize:13,fontWeight:700,color:"#92400e"}}>📌 {copyMove.lesson.className} — tap a cell to copy or move</div>
      <button style={{background:"none",border:"none",color:"#92400e",fontWeight:800,fontSize:18,cursor:"pointer"}} onClick={()=>setCopyMove(null)}>✕</button>
    </div>}
    <div style={{flex:1,overflowY:"auto"}}><div style={{overflowX:"auto",padding:"8px 0 16px"}}>
      <table style={{borderCollapse:"collapse",tableLayout:"fixed",width:"100%",fontSize:11}}>
        <colgroup><col style={{width:50}}/>{days.map(d=><col key={d} style={{width:`${Math.floor((100-13)/structure.cycleLength)}%`}}/>)}</colgroup>
        <thead><tr>
          <th style={{padding:"6px 4px",background:T.surface2,fontWeight:700,color:T.textSub,textAlign:"left",borderBottom:`2px solid ${T.border}`,fontSize:10}}></th>
          {days.map(d=><th key={d} style={{padding:"6px 3px",background:T.surface2,fontWeight:700,color:T.textSub,textAlign:"center",borderBottom:`2px solid ${T.border}`,fontSize:10,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{dayLabel(d-1)}</th>)}
        </tr></thead>
        <tbody>{structure.periods.map(p=>{
          if(p.type==="break"){
            const isLunch=p.label.toLowerCase().includes("lunch");
            const bColor=isLunch?"#4F86C6":"#94a3b8";
            const bgBase=isLunch?"#e8eeff":"#f1f5f9";
            return<tr key={p.id}>
              <td style={{padding:"3px 4px",background:bgBase,borderBottom:`1px solid ${T.border}`,fontSize:9,fontWeight:700,color:bColor,whiteSpace:"nowrap"}}>
                <div>{isLunch?"🍽":"☕"}</div>
                <div style={{color:T.textHint,fontWeight:400,fontSize:8}}>{p.start}</div>
              </td>
              {days.map(d=>{
                const bKey=breakNoteKey(d,p);
                const bNote=notes[bKey]||null;
                const bType=bNote?.type?breakTypeInfo(bNote.type):null;
                return<td key={d} style={{padding:"2px 3px",background:bNote?`${bType?.color||bColor}18`:bgBase,borderBottom:`1px solid ${T.border}`,textAlign:"center",cursor:"pointer",borderTop:`1px solid ${bNote?bType?.color||bColor:T.border}`}} onClick={()=>openBreak(bKey,p,d)}>
                  {bNote
                    ?<div style={{fontSize:8,fontWeight:700,color:bType?.color||bColor,lineHeight:1.3}}>{bType?.icon}<div style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:60,margin:"0 auto",fontSize:7}}>{bNote.note||bType?.label}</div></div>
                    :<div style={{fontSize:10,color:T.textHint,fontWeight:300}}>·</div>
                  }
                </td>;
              })}
            </tr>;
          }
          return<tr key={p.id}>
            <td style={{padding:"6px 4px",background:T.surface2,borderBottom:`1px solid ${T.border}`,fontSize:10}}><div style={{fontWeight:700,color:T.textSub}}>{p.label.replace("Period ","P")}</div><div style={{color:T.textHint,fontSize:9,marginTop:1}}>{p.start}</div></td>
            {days.map(d=>{
              const key=`d${d}_${p.id}`,lesson=timetable[key];
              const cc=getClassColor(lesson),sc=getSubjectColor(lesson),rc=getRoomColor(lesson);
              const lc=lesson?.className?intensify(cc):T.textHint;
              const isFrom=copyMove&&copyMove.fromKey===key;
              const isTarget=copyMove&&!isFrom;
              return<td key={d}
                style={{padding:"5px 3px",borderBottom:`1px solid ${T.border}`,textAlign:"center",cursor:"pointer",background:isFrom?"#fef9c3":isTarget?`${T.accent}10`:lesson?`${cc}18`:T.surface,borderTop:isFrom?"2px solid #d97706":lesson?`2px solid ${cc}`:`2px solid ${T.border}`,outline:isTarget?`1px dashed ${T.accent}`:"none"}}
                onClick={()=>copyMove?handleCopyMoveTo(d,p.id,"copy"):handleCellClick(d,p,lesson)}
                onMouseDown={()=>handlePressStart(d,p,lesson,key)}
                onMouseUp={handlePressEnd}
                onTouchStart={()=>handlePressStart(d,p,lesson,key)}
                onTouchEnd={handlePressEnd}>
                {isTarget&&!lesson&&<div style={{color:T.accent,fontSize:11,fontWeight:700}}>+</div>}
                {lesson?(<><div style={{fontWeight:800,color:isFrom?"#d97706":lc,fontSize:12,lineHeight:1.2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.className}</div>{lesson.subject&&<div style={{fontSize:9,color:sc,fontWeight:600,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.subject}</div>}{lesson.room&&<div style={{fontSize:8,color:rc,fontWeight:600,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.room}</div>}</>):<div style={{color:T.textHint,fontSize:16,fontWeight:300}}>+</div>}
              </td>;
            })}
          </tr>;
        })}</tbody>
      </table>
    </div></div>

    {/* Copy or Move picker — shown when a target is tapped */}
    {copyMove&&copyMove.pendingTarget&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:600}}>
      <div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,padding:24}}>
        <div style={{fontWeight:800,fontSize:16,color:T.text,marginBottom:4}}>Move or Copy?</div>
        <div style={{fontSize:13,color:T.textSub,marginBottom:16}}>{copyMove.lesson.className} → {dayLabel(copyMove.pendingTarget.day-1)} · {copyMove.pendingTarget.periodLabel}</div>
        <div style={{display:"flex",gap:10}}>
          <button style={{...Btn("#1e3a5f"),flex:1}} onClick={()=>handleCopyMoveTo(copyMove.pendingTarget.day,copyMove.pendingTarget.periodId,"move")}>Move</button>
          <button style={{...Btn(T.accent),flex:1}} onClick={()=>handleCopyMoveTo(copyMove.pendingTarget.day,copyMove.pendingTarget.periodId,"copy")}>Copy</button>
        </div>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginTop:10}} onClick={()=>setCopyMove(null)}>Cancel</button>
      </div>
    </div>}

    {editingCell&&<CellEditModal cell={editingCell} structure={structure} timetable={timetable} T={T} dayLabel={dayLabel} classColors={classColors} setClassColors={setClassColors} subjectColors={subjectColors} setSubjectColors={setSubjectColors} roomColors={roomColors} setRoomColors={setRoomColors} onSave={(key,val)=>{
  setTimetable(prev=>{
    const next={...prev,[key]:val};
    // If curriculum fields are present, propagate to all slots of the same class
    if(val?.className){
      const CURR_FIELDS=["keyStage","yearGroup","examBoard","qualification","specName","specCode","tier","setTexts","customSpecNotes"];
      const hasCurr=CURR_FIELDS.some(f=>val[f]);
      if(hasCurr){
        Object.entries(next).forEach(([k,slot])=>{
          if(k!==key&&slot?.className===val.className){
            const updated={...slot};
            CURR_FIELDS.forEach(f=>{if(val[f])updated[f]=val[f];});
            next[k]=updated;
          }
        });
      }
    }
    return next;
  });
  setEditingCell(null);
}} onClose={()=>setEditingCell(null)}/>}
  </div>;
}

// ── CELL EDIT MODAL ───────────────────────────────────────────────────────────
function CellEditModal({cell,structure,timetable,T,dayLabel,classColors,setClassColors,subjectColors,setSubjectColors,roomColors,setRoomColors,onSave,onClose}){
  const key=`d${cell.dayNum}_${cell.periodId}`;
  const[form,setForm]=useState({
    className:"",subject:"",room:"",
    keyStage:"",yearGroup:"",examBoard:"",qualification:"",
    specName:"",specCode:"",tier:"",setTexts:"",customSpecNotes:"",
    ...(cell.current||{})
  });
  const[ctab,setCtab]=useState("details");
  const period=structure.periods.find(p=>p.id===cell.periodId);
  const subjects=[...new Set(Object.values(timetable).map(l=>l?.subject).filter(Boolean))];
  const classes=[...new Set(Object.values(timetable).map(l=>l?.className).filter(Boolean))];
  const rooms=[...new Set(Object.values(timetable).map(l=>l?.room).filter(Boolean))];

  // Auto-suggest spec from board+qual+subject
  const suggestedSpec=COMMON_SPECS[`${form.examBoard}|${form.qualification}|${form.subject}`]||"";

  // Year group options from key stage
  const yearGroupOptions={
    KS3:["Year 7","Year 8","Year 9"],
    KS4:["Year 10","Year 11"],
    KS5:["Year 12","Year 13"],
    "KS3/4":["Year 7","Year 8","Year 9","Year 10","Year 11"],
    Mixed:["Mixed"],Other:["Other"],
  };

  const ColorPicker=({colorStore,setColorStore,applyKey,label})=>{
    const cur=colorStore[applyKey]||null;
    return<div style={{marginBottom:16}}>
      <div style={{fontSize:12,fontWeight:700,color:T.textSub,marginBottom:6,textTransform:"uppercase",letterSpacing:0.5}}>{label}: {applyKey}</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{SWATCH_PALETTE.map(c=><div key={c} onClick={()=>setColorStore(p=>({...p,[applyKey]:c}))} style={{width:28,height:28,borderRadius:"50%",background:c,cursor:"pointer",border:cur===c?`3px solid ${T.text}`:`2px solid ${T.border}`,boxSizing:"border-box",transform:cur===c?"scale(1.2)":"scale(1)",transition:"transform 0.1s"}}/>)}{cur&&<div onClick={()=>setColorStore(p=>{const n={...p};delete n[applyKey];return n;})} style={{width:28,height:28,borderRadius:"50%",background:T.surface2,cursor:"pointer",border:`1.5px dashed ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,color:T.textSub}}>✕</div>}</div>
      {applyKey&&cur&&<div style={{fontSize:11,color:T.textSub,marginTop:4}}>Applies to all "{applyKey}" entries.</div>}
    </div>;
  };

  const sel=(val,opts,onChange,placeholder)=><select style={{...Inp(T),marginBottom:8}} value={val} onChange={e=>onChange(e.target.value)}>
    <option value="">{placeholder}</option>
    {opts.map(o=><option key={o} value={o}>{o}</option>)}
  </select>;

  return<BModal title={`${period?.label} · ${dayLabel(cell.dayNum-1)}`} T={T} onClose={onClose}>
    <div style={{display:"flex",gap:0,marginBottom:16,background:T.surface2,borderRadius:10,padding:3}}>
      {[{id:"details",l:"Class"},{id:"curriculum",l:"Curriculum"},{id:"colours",l:"Colours"}].map(t=>(
        <button key={t.id} style={{flex:1,padding:"8px",borderRadius:8,border:"none",background:ctab===t.id?T.surface:"transparent",color:ctab===t.id?T.text:T.textSub,fontWeight:700,cursor:"pointer",fontSize:12}} onClick={()=>setCtab(t.id)}>{t.l}</button>
      ))}
    </div>

    {ctab==="details"&&<>
      <Lbl T={T}>Class Name</Lbl>
      <input style={Inp(T)} value={form.className} onChange={e=>setForm(f=>({...f,className:e.target.value}))} placeholder="e.g. 10B" list="cl-list"/>
      <datalist id="cl-list">{classes.map(c=><option key={c} value={c}/>)}</datalist>
      <Lbl T={T}>Subject</Lbl>
      <select style={{...Inp(T),marginBottom:8}} value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))}>
        <option value="">Select subject...</option>
        {SUBJECTS.map(s=><option key={s} value={s}>{s}</option>)}
      </select>
      {!SUBJECTS.includes(form.subject)&&form.subject&&<input style={Inp(T)} value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))} placeholder="Type subject name"/>}
      <Lbl T={T}>Room</Lbl>
      <input style={Inp(T)} value={form.room} onChange={e=>setForm(f=>({...f,room:e.target.value}))} placeholder="e.g. E4" list="room-list"/>
      <datalist id="room-list">{rooms.map(r=><option key={r} value={r}/>)}</datalist>
    </>}

    {ctab==="curriculum"&&<>
      <div style={{fontSize:12,color:T.textSub,marginBottom:12,lineHeight:1.5}}>
        This information helps AI plan spec-aware lessons for this class.
      </div>
      <Lbl T={T}>Key Stage</Lbl>
      {sel(form.keyStage,KEY_STAGES,v=>setForm(f=>({...f,keyStage:v,qualification:"",yearGroup:""})),"Select key stage...")}

      {form.keyStage&&<>
        <Lbl T={T}>Year Group</Lbl>
        {sel(form.yearGroup,yearGroupOptions[form.keyStage]||["Other"],v=>setForm(f=>({...f,yearGroup:v})),"Select year group...")}

        <Lbl T={T}>Exam Board</Lbl>
        {sel(form.examBoard,EXAM_BOARDS,v=>setForm(f=>({...f,examBoard:v,qualification:"",specName:"",specCode:""})),"Select exam board...")}

        {form.examBoard&&<>
          <Lbl T={T}>Qualification</Lbl>
          {sel(form.qualification,QUALIFICATIONS[form.keyStage]||["Other"],v=>setForm(f=>({...f,qualification:v,specName:"",specCode:""})),"Select qualification...")}

          {form.qualification&&<>
            <Lbl T={T}>Specification</Lbl>
            {suggestedSpec&&!form.specName&&<div style={{marginBottom:6}}>
              <button style={{...OutBtn(T),fontSize:12,padding:"4px 10px"}} onClick={()=>setForm(f=>({...f,specName:suggestedSpec}))}>
                ✓ Use {suggestedSpec}
              </button>
            </div>}
            <input style={Inp(T)} value={form.specName} onChange={e=>setForm(f=>({...f,specName:e.target.value}))} placeholder="e.g. English Literature (8702)"/>

            <Lbl T={T}>Specification Code</Lbl>
            <input style={Inp(T)} value={form.specCode} onChange={e=>setForm(f=>({...f,specCode:e.target.value}))} placeholder="e.g. 8702"/>

            {form.keyStage==="KS4"&&<>
              <Lbl T={T}>Tier</Lbl>
              {sel(form.tier,["Higher","Foundation","Not tiered"],v=>setForm(f=>({...f,tier:v})),"Select tier...")}
            </>}

            <Lbl T={T}>Set Texts / Topics</Lbl>
            <input style={Inp(T)} value={form.setTexts} onChange={e=>setForm(f=>({...f,setTexts:e.target.value}))} placeholder="e.g. Macbeth, An Inspector Calls, Poetry Anthology"/>

            <Lbl T={T}>Additional Spec Notes</Lbl>
            <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.customSpecNotes} onChange={e=>setForm(f=>({...f,customSpecNotes:e.target.value}))} placeholder="Paste relevant spec content or assessment objectives here..."/>
          </>}
        </>}
      </>}

      {/* Spec summary badge */}
      {(form.examBoard||form.keyStage)&&<div style={{marginTop:8,padding:"8px 12px",background:`${T.accent}10`,borderRadius:8,border:`1px solid ${T.accent}`,fontSize:12,color:T.accent,fontWeight:700}}>
        {[form.keyStage,form.yearGroup,form.examBoard,form.qualification,form.specName,form.tier].filter(Boolean).join(" · ")}
      </div>}
    </>}

    {ctab==="colours"&&<>{!form.className&&!form.subject&&!form.room
      ?<div style={{color:T.textHint,textAlign:"center",padding:"20px 0"}}>Add class details first.</div>
      :<><div style={{fontSize:13,color:T.textSub,marginBottom:12}}>Colours apply to all matching entries.</div>
        {form.className&&<ColorPicker colorStore={classColors} setColorStore={setClassColors} applyKey={form.className} label="Class"/>}
        {form.subject&&<ColorPicker colorStore={subjectColors} setColorStore={setSubjectColors} applyKey={form.subject} label="Subject"/>}
        {form.room&&<ColorPicker colorStore={roomColors} setColorStore={setRoomColors} applyKey={form.room} label="Room"/>}
      </>}
    </>}

    <div style={{display:"flex",gap:8,marginTop:16}}>
      {cell.current&&<button style={{flex:1,padding:12,background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:12,fontWeight:800,cursor:"pointer"}} onClick={()=>onSave(key,null)}>Clear</button>}
      <button style={{...Btn("#1e3a5f"),flex:2}} onClick={()=>onSave(key,form)}>Save</button>
    </div>
  </BModal>;
}

// ── PLAN PAGE with date navigation ────────────────────────────────────────────
function PlanPage({lessonKey,period,lesson,notes,setNotes,T,fs,getLessonColor,getClassColor,getSubjectColor,pop,schoolData,structure,timetable,customTemplates,classes,push}){
  const[dateIdx,setDateIdx]=useState(0);
  const[showTemplatePicker,setShowTemplatePicker]=useState(false);
  const[showPrintPreview,setShowPrintPreview]=useState(false);
  const color=getClassColor(lesson);
  const badge=specBadge(lesson);
  const allTemplates=getAllTemplates(customTemplates);

  // Build full cross-slot timeline for this class:
  // all slots this class occupies across the cycle, each mapped to every
  // calendar date in the term — merged and sorted chronologically.
  // Each entry: {date, slotKey, period, dayNum}
  const allLessonOccurrences=React.useMemo(()=>{
    if(!lesson?.className||!schoolData?.termStart)return[];
    const slots=[];
    structure.periods.forEach(p=>{
      if(p.type!=="lesson")return;
      for(let d=1;d<=structure.cycleLength;d++){
        const k=`d${d}_${p.id}`;
        const sl=timetable[k];
        if(sl?.className===lesson.className){
          slots.push({slotKey:k,period:p,dayNum:d});
        }
      }
    });
    // For each slot, get all calendar dates and combine
    const entries=[];
    slots.forEach(({slotKey,period,dayNum})=>{
      const dates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]);
      dates.forEach(date=>{entries.push({date,slotKey,period,dayNum});});
    });
    // Sort by date, then by period start time within same date
    entries.sort((a,b)=>{
      if(a.date!==b.date)return a.date.localeCompare(b.date);
      return timeToMins(a.period.start)-timeToMins(b.period.start);
    });
    return entries;
  },[lesson?.className,structure,timetable,schoolData]);

  useEffect(()=>{
    if(allLessonOccurrences.length===0)return;
    const today=todayISO();
    // Start at closest occurrence to today
    let best=0;
    allLessonOccurrences.forEach(({date,slotKey},i)=>{
      if(date<=today&&slotKey===lessonKey)best=i;
      else if(date<=today&&best===0)best=i;
    });
    // Prefer the entry matching the original lessonKey today
    const exactMatch=allLessonOccurrences.findIndex(({date,slotKey})=>date===today&&slotKey===lessonKey);
    setDateIdx(exactMatch>=0?exactMatch:Math.min(best,allLessonOccurrences.length-1));
  },[allLessonOccurrences.length]);

  const currentEntry=allLessonOccurrences[dateIdx]||null;
  const currentDate=currentEntry?.date||null;
  const currentSlotKey=currentEntry?.slotKey||lessonKey;
  const currentPeriodEntry=currentEntry?.period||period;
  const isPastLesson=currentDate&&currentDate<todayISO();
  // Note key is date-specific for the current slot
  const noteKey=currentDate?`${currentSlotKey}_${currentDate}`:currentSlotKey;
  const existing=notes[noteKey]||notes[currentSlotKey]||{};
  const activeTemplateId=existing._templateId||"standard";
  const activeTemplate=getTemplate(activeTemplateId,customTemplates);

  // Build empty form from template fields
  const emptyForm=(tpl)=>{
    const f={_templateId:tpl.id};
    tpl.fields.forEach(field=>{f[field.id]="";});
    return f;
  };

  const[form,setForm]=useState({...emptyForm(activeTemplate),...existing});
  const[dirty,setDirty]=useState(false);
  const[saved,setSaved]=useState(false);
  const[showCopyModal,setShowCopyModal]=useState(false);
  const[aiState,setAiState]=useState("idle"); // idle | loading | done | error
  const[aiError,setAiError]=useState("");
  const[aiFieldState,setAiFieldState]=useState({}); // {fieldId: "loading"|"done"}

  useEffect(()=>{
    const e=notes[noteKey]||notes[lessonKey]||{};
    const tpl=getTemplate(e._templateId||"standard",customTemplates);
    setForm({...emptyForm(tpl),...e});
    setDirty(false);setSaved(false);
  },[noteKey]);

  const handleChange=(k,v)=>{setForm(f=>({...f,[k]:v}));setDirty(true);setSaved(false);};
  const handleSave=()=>{setNotes(p=>({...p,[noteKey]:{...(p[noteKey]||{}),...form}}));setSaved(true);setDirty(false);setTimeout(()=>setSaved(false),1500);};

  const switchTemplate=(tpl)=>{
    const newForm={...emptyForm(tpl),...form,_templateId:tpl.id};
    setForm(newForm);setDirty(true);setSaved(false);setShowTemplatePicker(false);
  };

  const labelColor=lesson?.className?intensify(color):"#475569";
  const currentTemplate=getTemplate(form._templateId||"standard",customTemplates);

  // ── AI LESSON PLANNING ───────────────────────────────────────────────────────
  const buildAIPrompt=(fieldId=null)=>{
    const cls=classes.find(c=>c.className===lesson?.className)||lesson||{};
    const specContext=[
      cls.keyStage&&`Key Stage: ${cls.keyStage}`,
      cls.yearGroup&&`Year Group: ${cls.yearGroup}`,
      cls.examBoard&&`Exam Board: ${cls.examBoard}`,
      cls.qualification&&`Qualification: ${cls.qualification}`,
      cls.specName&&`Specification: ${cls.specName}`,
      cls.specCode&&`Specification Code: ${cls.specCode}`,
      cls.tier&&`Tier: ${cls.tier}`,
      cls.setTexts&&`Set Texts/Topics: ${cls.setTexts}`,
      cls.customSpecNotes&&`Assessment Objectives: ${cls.customSpecNotes}`,
    ].filter(Boolean).join("\n");

    const existingContent=currentTemplate.fields
      .filter(f=>form[f.id]&&f.id!==fieldId)
      .map(f=>`${f.label}: ${form[f.id]}`)
      .join("\n");

    const durationMins=currentPeriodEntry
      ?timeToMins(currentPeriodEntry.end)-timeToMins(currentPeriodEntry.start)
      :60;

    if(fieldId){
      const field=currentTemplate.fields.find(f=>f.id===fieldId);
      return`You are an expert UK secondary school teacher and curriculum designer.

Class: ${lesson?.className||"Unknown class"}
Subject: ${lesson?.subject||"Unknown subject"}
${specContext}
Lesson date: ${currentDate?formatDate(currentDate):""}
Lesson duration: ${durationMins} minutes

Current lesson plan:
${existingContent||"(no other fields completed yet)"}

Generate ONLY the content for: ${field?.label||fieldId}
${field?.placeholder?`Guidance: ${field.placeholder}`:""}

Respond with ONLY the content for this field — no labels, no preamble, no explanation. Write as a practising teacher would.`;
    }

    return`You are an expert UK secondary school teacher and curriculum designer.

Generate a complete, detailed lesson plan for the following class. The plan must be specific, practical and immediately usable.

Class: ${lesson?.className||"Unknown class"}
Subject: ${lesson?.subject||"Unknown subject"}
${specContext}
Lesson date: ${currentDate?formatDate(currentDate):""}
Lesson duration: ${durationMins} minutes
${form.objective?`Lesson objective (already set by teacher): ${form.objective}`:""}

${specContext?`This is a ${cls.examBoard||""} ${cls.qualification||""} class. Reference the assessment objectives and specification requirements in your planning. Use appropriate exam board terminology and command words.`:""}

Return ONLY a JSON object with these exact keys matching the lesson template fields:
${currentTemplate.fields.filter(f=>f.id!=="reflection").map(f=>`"${f.id}": "${f.label} content here"`).join(",\n")}

Rules:
- Write as a practising teacher would — practical, specific, classroom-ready
- If a learning objective is already provided, build the rest of the plan around it
- Starter should be 5-10 minutes, engaging, linked to prior knowledge
- Main activity should fill most of the lesson time (${Math.round(durationMins*0.6)} minutes approx)
- Differentiation must be specific: name support strategies AND extension tasks
- If set texts are provided, reference them specifically with act/chapter/page where appropriate
- Respond ONLY with the JSON object — no markdown, no explanation, no preamble`;
  };

  const draftWithAI=async()=>{
    if(aiState==="loading")return;
    setAiState("loading");
    try{
      if(!ANTHROPIC_API_KEY||ANTHROPIC_API_KEY==="YOUR_API_KEY_HERE"){
        throw new Error("No API key set — add your Anthropic API key to the ANTHROPIC_API_KEY constant");
      }
      const response=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:ANTHROPIC_HEADERS,
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1500,
          messages:[{role:"user",content:buildAIPrompt()}],
        }),
      });
      if(!response.ok){
        const errData=await response.json().catch(()=>({}));
        throw new Error(`API error ${response.status}: ${errData?.error?.message||response.statusText}`);
      }
      const data=await response.json();
      const text=data.content?.find(b=>b.type==="text")?.text||"";
      const clean=text.replace(/```json|```/g,"").trim();
      let parsed;
      try{parsed=JSON.parse(clean);}catch{throw new Error("AI returned unexpected format — try again");}
      // Merge AI output into form — don't overwrite fields teacher has filled in manually
      const merged={...form};
      currentTemplate.fields.forEach(f=>{
        if(parsed[f.id]&&(!form[f.id]||form[f.id].trim()===""))merged[f.id]=parsed[f.id];
        else if(parsed[f.id])merged[f.id]=parsed[f.id]; // AI always wins on full draft
      });
      setForm(merged);
      setDirty(true);
      setAiState("done");
      setTimeout(()=>setAiState("idle"),3000);
    }catch(err){
      console.error("AI error:",err);
      setAiState("error");
      setAiError(err.message||"Unknown error");
      setTimeout(()=>{setAiState("idle");setAiError("");},5000);
    }
  };

  const draftFieldWithAI=async(fieldId)=>{
    if(aiFieldState[fieldId]==="loading")return;
    setAiFieldState(s=>({...s,[fieldId]:"loading"}));
    try{
      if(!ANTHROPIC_API_KEY||ANTHROPIC_API_KEY==="YOUR_API_KEY_HERE"){
        throw new Error("No API key set");
      }
      const response=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:ANTHROPIC_HEADERS,
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:400,
          messages:[{role:"user",content:buildAIPrompt(fieldId)}],
        }),
      });
      if(!response.ok){
        const errData=await response.json().catch(()=>({}));
        throw new Error(`API error ${response.status}: ${errData?.error?.message||response.statusText}`);
      }
      const data=await response.json();
      const text=data.content?.find(b=>b.type==="text")?.text||"";
      handleChange(fieldId,text.trim());
      setAiFieldState(s=>({...s,[fieldId]:"done"}));
      setTimeout(()=>setAiFieldState(s=>({...s,[fieldId]:undefined})),2000);
    }catch(err){
      console.error("Field AI error:",err);
      setAiFieldState(s=>({...s,[fieldId]:"error"}));
      setTimeout(()=>setAiFieldState(s=>({...s,[fieldId]:undefined})),2000);
    }
  };

  // Export as JSON
  const exportJSON=()=>{
    const data={lesson:{className:lesson?.className,subject:lesson?.subject,room:lesson?.room},period:{label:period?.label,start:period?.start,end:period?.end},date:currentDate,template:currentTemplate.name,fields:currentTemplate.fields.map(f=>({label:f.label,value:form[f.id]||""}))};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download=`${lesson?.className||"lesson"}_plan_${currentDate||"draft"}.json`;a.click();
  };

  // Print to PDF
  const printPlan=()=>{
    const win=window.open("","_blank");
    const fields=currentTemplate.fields.map(f=>`<div style="margin-bottom:20px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">${f.icon||""} ${f.label}</div><div style="min-height:60px;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:14px;white-space:pre-wrap">${form[f.id]||""}</div></div>`).join("");
    win.document.write(`<!DOCTYPE html><html><head><title>Lesson Plan</title><style>body{font-family:sans-serif;max-width:800px;margin:40px auto;padding:0 20px;color:#1e293b}h1{font-size:24px;margin:0}h2{font-size:14px;color:#64748b;margin:4px 0 0}@media print{body{margin:20px}}</style></head><body><div style="border-left:4px solid #1e3a5f;padding-left:16px;margin-bottom:30px"><h1>${lesson?.className||""} — ${lesson?.subject||""}</h1><h2>${period?.label||""} · ${period?.start||""}–${period?.end||""} · ${currentDate?formatDate(currentDate):""}</h2><div style="margin-top:4px;font-size:12px;color:#94a3b8">Template: ${currentTemplate.name}</div></div>${fields}<script>window.print();</script></body></html>`);
    win.document.close();
  };

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <div style={{background:T.primary,color:"white",padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}>
      <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700}} onClick={pop}>← Back</button>
      <div style={{flex:1}}><div style={{fontWeight:800,fontSize:16}}>Lesson Plan</div>{lesson&&<div style={{fontSize:12,opacity:0.8}}>{lesson.className}{lesson.subject?` · ${lesson.subject}`:""}</div>}</div>
      <div style={{display:"flex",gap:6}}>
        <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:2}}>
          <button style={{background:aiState==="loading"?"rgba(139,92,246,0.4)":aiState==="done"?"rgba(22,163,74,0.4)":aiState==="error"?"rgba(220,38,38,0.4)":"rgba(139,92,246,0.25)",border:"1.5px solid rgba(255,255,255,0.3)",borderRadius:8,color:"white",padding:"6px 10px",cursor:aiState==="loading"?"not-allowed":"pointer",fontSize:12,fontWeight:700,display:"flex",alignItems:"center",gap:4,whiteSpace:"nowrap"}} onClick={draftWithAI} title="Draft full lesson plan with AI">
            {aiState==="loading"?<>⏳ Drafting...</>:aiState==="done"?<>✓ Drafted!</>:aiState==="error"?<>⚠ Error</>:<>✨ Draft with AI</>}
          </button>
          {aiError&&<div style={{fontSize:9,color:"#fca5a5",maxWidth:120,textAlign:"right",lineHeight:1.2}}>{aiError}</div>}
        </div>
        <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 10px",cursor:"pointer",fontSize:13}} onClick={printPlan} title="Print / Save PDF">🖨️</button>
        <PremiumBtn style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 10px",cursor:"pointer",fontSize:13,position:"relative"}} onClick={()=>exportSingleLesson(lesson,currentPeriodEntry||period,currentDate,currentTemplate,noteKey,notes)} title="Export blank template (fill & re-import)">📤</PremiumBtn>
      </div>
    </div>

    {/* Date navigator */}
    {allLessonOccurrences.length>0&&<div style={{background:T.surface2,borderBottom:`1px solid ${T.border}`,padding:"8px 12px",display:"flex",alignItems:"center",gap:8}}>
      <button style={{background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"4px 10px",cursor:dateIdx>0?"pointer":"not-allowed",color:dateIdx>0?T.text:T.textHint,fontWeight:700,fontSize:16}} onClick={()=>{if(dateIdx>0)setDateIdx(i=>i-1);}} disabled={dateIdx===0}>‹</button>
      <div style={{flex:1,textAlign:"center"}}>
        <div style={{fontWeight:800,fontSize:14,color:T.text}}>{currentDate?formatDate(currentDate):"No dates"}</div>
        <div style={{fontSize:11,color:T.textHint}}>{currentPeriodEntry?.label} · {dateIdx+1} of {allLessonOccurrences.length} lessons this term</div>
      </div>
      <button style={{background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"4px 10px",cursor:dateIdx<allLessonOccurrences.length-1?"pointer":"not-allowed",color:dateIdx<allLessonOccurrences.length-1?T.text:T.textHint,fontWeight:700,fontSize:16}} onClick={()=>{if(dateIdx<allLessonOccurrences.length-1)setDateIdx(i=>i+1);}} disabled={dateIdx===allLessonOccurrences.length-1}>›</button>
    </div>}

    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 100px"}}>
      {/* Lesson info card */}
      <div style={{background:T.surface2,borderRadius:10,padding:"10px 14px",marginBottom:12,borderLeft:`4px solid ${color}`}}>
        <div style={{fontSize:16*fs,fontWeight:800,color:labelColor}}>{lesson?.className||"No class"}</div>
        <div style={{fontSize:13,fontWeight:700,color,marginTop:2}}>{lesson?.subject}</div>
        <div style={{fontSize:12,color:T.textSub,marginTop:2}}>{currentPeriodEntry?.label||period?.label} · {currentPeriodEntry?.start||period?.start}–{currentPeriodEntry?.end||period?.end}{lesson?.room?` · 📍${lesson.room}`:""}</div>
        {currentDate&&<div style={{fontSize:12,color:isPastLesson?T.textHint:T.accent,fontWeight:isPastLesson?400:600,marginTop:2}}>📅 {formatDate(currentDate)}{isPastLesson?" (past)":""}</div>}
      </div>

      {/* Template picker */}
      <div style={{marginBottom:12}}>
        <button style={{width:"100%",padding:"9px 14px",background:T.surface2,border:`1px solid ${T.border}`,borderRadius:10,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center"}} onClick={()=>setShowTemplatePicker(p=>!p)}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:16}}>{currentTemplate.icon}</span>
            <div style={{textAlign:"left"}}>
              <div style={{fontSize:13,fontWeight:700,color:T.text}}>{currentTemplate.name}</div>
              <div style={{fontSize:11,color:T.textHint}}>{currentTemplate.fields.length} fields · tap to change template</div>
            </div>
          </div>
          <span style={{color:T.textHint,fontSize:13}}>{showTemplatePicker?"▲":"▼"}</span>
        </button>
        {showTemplatePicker&&<div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:10,marginTop:4,overflow:"hidden"}}>
          {allTemplates.map((tpl,i)=>(
            <div key={tpl.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",background:form._templateId===tpl.id?`${color}10`:"transparent",borderBottom:i<allTemplates.length-1?`1px solid ${T.border}`:"none",cursor:"pointer"}} onClick={()=>switchTemplate(tpl)}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontSize:18}}>{tpl.icon}</span>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:form._templateId===tpl.id?color:T.text}}>{tpl.name}</div>
                  <div style={{fontSize:11,color:T.textHint}}>{tpl.fields.length} fields{tpl.builtIn?" · built-in":" · custom"}</div>
                </div>
              </div>
              {form._templateId===tpl.id&&<span style={{color,fontSize:14}}>✓</span>}
            </div>
          ))}
          <div style={{padding:"10px 14px",borderTop:`1px solid ${T.border}`,background:T.surface2}}>
            <button style={{...OutBtn(T),width:"100%",justifyContent:"center",fontSize:12}} onClick={()=>{setShowTemplatePicker(false);push({name:"templateBank"});}}>⚙️ Manage Templates</button>
          </div>
        </div>}
      </div>

      {/* Plan fields from template */}
      {currentTemplate.fields.map(field=>{
        const isReflection=field.id==="reflection";
        const locked=isReflection&&currentDate&&currentDate>todayISO();
        const faiState=aiFieldState[field.id];
        return<div key={field.id}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:2}}>
            <Lbl T={T} style={{marginBottom:0}}>{field.icon} {field.label}{locked&&<span style={{fontSize:10,color:T.textHint,fontWeight:400,marginLeft:6}}>(available after lesson)</span>}</Lbl>
            {!locked&&!isReflection&&<button style={{background:"none",border:`1px solid ${faiState==="done"?"#16a34a":faiState==="error"?"#dc2626":"#8b5cf6"}`,borderRadius:6,padding:"2px 7px",cursor:faiState==="loading"?"not-allowed":"pointer",fontSize:10,fontWeight:700,color:faiState==="done"?"#16a34a":faiState==="error"?"#dc2626":"#8b5cf6",whiteSpace:"nowrap"}} onClick={()=>draftFieldWithAI(field.id)}>
              {faiState==="loading"?"⏳":faiState==="done"?"✓":faiState==="error"?"⚠":"✨"} AI
            </button>}
          </div>
          <textarea
            style={{...Inp(T),minHeight:64,resize:"vertical",opacity:locked?0.4:1,cursor:locked?"not-allowed":"text"}}
            value={form[field.id]||""}
            onChange={e=>{if(!locked)handleChange(field.id,e.target.value);}}
            placeholder={locked?"Reflection is available after the lesson has passed":field.placeholder}
            rows={3}
            readOnly={locked}
          />
        </div>;
      })}
    </div>

    <div style={{position:"sticky",bottom:0,background:T.surface,borderTop:`1px solid ${T.border}`,padding:"12px 16px"}}>
      <div style={{display:"flex",gap:8}}>
        <button style={{...Btn(saved?"#16a34a":dirty?"#1e3a5f":"#94a3b8"),flex:2,cursor:dirty?"pointer":"default",transition:"background 0.2s"}} onClick={dirty?handleSave:undefined}>
          {saved?"✓ Saved!":dirty?"Save Plan":"No changes"}
        </button>
        <button style={{...OutBtn(T),flex:1,justifyContent:"center",fontSize:13}} onClick={()=>setShowCopyModal(true)} title="Copy this plan to another class">
          📋 Copy to...
        </button>
      </div>
    </div>
    {showCopyModal&&<CopyPlanModal
      form={form}
      currentDate={currentDate}
      sourceClass={lesson?.className}
      classes={classes}
      timetable={timetable}
      notes={notes}
      setNotes={setNotes}
      schoolData={schoolData}
      structure={structure}
      T={T} fs={fs}
      onClose={()=>setShowCopyModal(false)}
    />}
  </div>;
}

// ── HW PAGE ───────────────────────────────────────────────────────────────────
function HWPage({lessonKey,period,lesson,notes,setNotes,T,fs,getLessonColor,getClassColor,pop}){
  const existing=(notes[lessonKey]||{}).homework||null;
  const[hw,setHw]=useState(existing||{title:"",description:"",dueDate:""});
  const[hasHw,setHasHw]=useState(!!existing);
  const color=getClassColor(lesson);
  const today=todayISO();
  const isOverdue=hasHw&&hw.dueDate&&hw.dueDate<=today;
  const labelColor=lesson?.className?intensify(color):"#475569";
  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <div style={{background:T.primary,color:"white",padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}>
      <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700}} onClick={pop}>← Back</button>
      <div><div style={{fontWeight:800,fontSize:16}}>Homework</div>{lesson&&<div style={{fontSize:12,opacity:0.8}}>{lesson.className}{lesson.subject?` · ${lesson.subject}`:""}</div>}</div>
    </div>
    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 100px"}}>
      <div style={{background:T.surface2,borderRadius:10,padding:"10px 14px",marginBottom:16,borderLeft:`4px solid ${color}`}}>
        <div style={{fontSize:16*fs,fontWeight:800,color:labelColor}}>{lesson?.className}</div>
        <div style={{fontSize:12,color:T.textSub,marginTop:2}}>{period?.label} · {period?.start}–{period?.end}</div>
      </div>
      {!hasHw&&<div style={{textAlign:"center",padding:"30px 0"}}><div style={{fontSize:40,marginBottom:12}}>📝</div><div style={{color:T.textSub,marginBottom:20}}>No homework set for this lesson.</div><button style={Btn(T.accent)} onClick={()=>setHasHw(true)}>+ Set Homework</button></div>}
      {hasHw&&<>
        {isOverdue&&<div style={{background:"#fef2f2",border:"1px solid #fecaca",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:13,color:"#dc2626",fontWeight:700}}>⚠️ This homework is overdue</div>}
        <Lbl T={T}>Title</Lbl><input style={Inp(T)} value={hw.title} onChange={e=>setHw(h=>({...h,title:e.target.value}))} placeholder="Homework title"/>
        <Lbl T={T}>Description</Lbl><textarea style={{...Inp(T),minHeight:80,resize:"vertical"}} value={hw.description} onChange={e=>setHw(h=>({...h,description:e.target.value}))} placeholder="Details..."/>
        <Lbl T={T}>Due Date</Lbl>
        <input style={{...Inp(T),color:isOverdue?"#dc2626":T.text,fontWeight:isOverdue?700:400}} type="date" value={hw.dueDate} onChange={e=>setHw(h=>({...h,dueDate:e.target.value}))}/>
        {isOverdue&&<div style={{fontSize:12,color:"#dc2626",fontWeight:700,marginTop:4}}>⚠ Due date has passed</div>}
        <button style={{...OutBtn(T),marginTop:16,color:"#dc2626",borderColor:"#fca5a5"}} onClick={()=>{setHasHw(false);setHw({title:"",description:"",dueDate:""});}}>Remove Homework</button>
      </>}
    </div>
    {hasHw&&<div style={{position:"sticky",bottom:0,background:T.surface,borderTop:`1px solid ${T.border}`,padding:"12px 16px"}}><button style={{...Btn("#1e3a5f"),width:"100%"}} onClick={()=>{setNotes(p=>({...p,[lessonKey]:{...(p[lessonKey]||{}),homework:hw}}));pop();}}>Save Homework</button></div>}
  </div>;
}

// ── PLANNING TAB ──────────────────────────────────────────────────────────────
function PlanningTab({classes,notes,T,fs,getLessonColor,getClassColor,getSubjectColor,onOpenClass,onOpenHW}){
  const today=todayISO();
  const[search,setSearch]=useState("");
  if(classes.length===0)return<div style={{textAlign:"center",padding:"40px 20px",color:T.textHint,lineHeight:1.8}}><div style={{fontSize:40,marginBottom:12}}>🗂</div><div style={{fontWeight:700,color:T.textSub,marginBottom:8}}>No classes yet</div><div style={{fontSize:13}}>Add lessons to your timetable first.</div></div>;
  const filtered=search.trim()?classes.filter(c=>c.className.toLowerCase().includes(search.toLowerCase())||c.subject.toLowerCase().includes(search.toLowerCase())):classes;
  return<div style={{paddingBottom:16}}>
    {/* Search bar */}
    <div style={{padding:"10px 12px 4px"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,background:T.surface2,border:`1px solid ${T.border}`,borderRadius:10,padding:"8px 12px"}}>
        <span style={{fontSize:14,color:T.textHint}}>🔍</span>
        <input
          style={{flex:1,border:"none",background:"transparent",outline:"none",fontSize:14,color:T.text,fontFamily:"inherit"}}
          placeholder="Search classes or subjects..."
          value={search}
          onChange={e=>setSearch(e.target.value)}
        />
        {search&&<button style={{background:"none",border:"none",color:T.textHint,cursor:"pointer",fontSize:16,padding:0,lineHeight:1}} onClick={()=>setSearch("")}>✕</button>}
      </div>
      {search&&<div style={{fontSize:11,color:T.textHint,marginTop:4,paddingLeft:4}}>{filtered.length} of {classes.length} classes</div>}
    </div>
    <div style={{padding:"4px 16px 8px",fontSize:12*fs,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase"}}>My Classes</div>
    {filtered.length===0&&<div style={{textAlign:"center",padding:"30px",color:T.textHint}}>No classes match "{search}"</div>}
    {filtered.map(cls=>{
      const cc=getClassColor({className:cls.className});
      const sc=getSubjectColor({subject:cls.subject});
      const labelColor=intensify(cc);
      const total=cls.slots.length,planned=cls.slots.filter(s=>notes[s.key]?.objective).length;
      const overdueHW=cls.slots.filter(s=>{const hw=notes[s.key]?.homework;return hw&&hw.dueDate<=today;}).length;
      const hwCount=cls.slots.filter(s=>notes[s.key]?.homework).length;
      return<div key={cls.className} style={{margin:"0 12px 10px",background:T.surface,borderRadius:12,border:`1px solid ${T.border}`,overflow:"hidden",boxShadow:"0 1px 4px rgba(0,0,0,0.05)"}}>
        <div style={{background:`${cc}15`,borderBottom:`1px solid ${T.border}`,padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:20*fs,fontWeight:800,color:labelColor}}>{cls.className}</div>
            <div style={{fontSize:13,color:sc,fontWeight:600,marginTop:2}}>{cls.subject}{cls.room?` · ${cls.room}`:""}</div>
            {specBadge(cls)&&<div style={{fontSize:10,color:T.textHint,marginTop:4,background:T.surface2,padding:"2px 8px",borderRadius:8,display:"inline-block",border:`1px solid ${T.border}`}}>{specBadge(cls)}{cls.specName?` · ${cls.specName}`:""}</div>}
          </div>
          <div style={{display:"flex",alignItems:"center",gap:6}}>{overdueHW>0&&<div style={{background:"#fef2f2",color:"#dc2626",fontSize:11,fontWeight:800,padding:"3px 8px",borderRadius:20,border:"1px solid #fecaca"}}>⚠ {overdueHW} overdue</div>}{hwCount>0&&overdueHW===0&&<div style={{background:"#fef3c7",color:"#92400e",fontSize:11,fontWeight:800,padding:"3px 8px",borderRadius:20}}>📝 {hwCount} HW</div>}</div>
        </div>
        <div style={{display:"flex",borderBottom:`1px solid ${T.border}`}}>
          {[{v:total,l:"lessons"},{v:planned,l:"planned",c:planned>0?"#16a34a":null},{v:`${Math.round((planned/Math.max(total,1))*100)}%`,l:"coverage",c:cc}].map((s,i)=>(
            <div key={i} style={{flex:1,padding:"10px 8px",textAlign:"center",borderRight:i<2?`1px solid ${T.border}`:"none"}}><div style={{fontSize:18,fontWeight:800,color:s.c||T.text}}>{s.v}</div><div style={{fontSize:10,color:T.textHint}}>{s.l}</div></div>
          ))}
        </div>
        <div style={{display:"flex"}}>
          <button style={{flex:1,padding:"12px 8px",background:"none",border:"none",cursor:"pointer",color:T.accent,fontWeight:700,fontSize:13,borderRight:`1px solid ${T.border}`}} onClick={()=>onOpenClass(cls)}>📋 Plan Lessons</button>
          <button style={{flex:1,padding:"12px 8px",background:"none",border:"none",cursor:"pointer",color:"#92400e",fontWeight:700,fontSize:13}} onClick={()=>onOpenHW(cls)}>📝 Homework Record</button>
        </div>
      </div>;
    })}
  </div>;
}

// ── CLASS PLANNING PAGE ───────────────────────────────────────────────────────
function ClassPlanningPage({classInfo,structure,timetable,notes,setNotes,schoolData,T,fs,getLessonColor,getClassColor,getSubjectColor,dayLabel,push,pop,units,setUnits,customTemplates,setImportModal}){
  const cc=getClassColor({className:classInfo.className});
  const color=cc;
  const labelColor=intensify(cc);
  const classUnits=units.filter(u=>u.className===classInfo.className);

  // Group slots by unit
  const slotUnit=(key)=>classUnits.find(u=>u.lessonKeys&&u.lessonKeys.includes(key))||null;
  const unassigned=classInfo.slots.filter(s=>!slotUnit(s.key));
  const green=classInfo.slots.filter(s=>planStatus(notes[s.key])==="green").length;
  const amber=classInfo.slots.filter(s=>planStatus(notes[s.key])==="amber").length;
  const total=classInfo.slots.length;

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <div style={{background:T.primary,color:"white",padding:"14px 16px"}}>
      <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700,marginBottom:10}} onClick={pop}>← Back</button>
      <div style={{fontSize:22*fs,fontWeight:800,color:"white"}}>{classInfo.className}</div>
      <div style={{fontSize:13,opacity:0.8,marginTop:2}}>{classInfo.subject}{classInfo.room?` · ${classInfo.room}`:""}</div>
      {specBadge(classInfo)&&<div style={{fontSize:11,marginTop:4,background:"rgba(255,255,255,0.15)",padding:"2px 10px",borderRadius:8,display:"inline-block",color:"white"}}>
        {specBadge(classInfo)}{classInfo.specName?` · ${classInfo.specName}`:""}
      </div>}
    </div>

    {/* Coverage bar with traffic light counts */}
    <div style={{background:T.surface,padding:"12px 16px",borderBottom:`1px solid ${T.border}`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
        <div style={{fontSize:12,fontWeight:700,color:T.textSub}}>Planning coverage</div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{display:"flex",alignItems:"center",gap:3}}><TrafficDot status="green" size={8}/><span style={{fontSize:11,color:T.textSub}}>{green}</span></div>
          <div style={{display:"flex",alignItems:"center",gap:3}}><TrafficDot status="amber" size={8}/><span style={{fontSize:11,color:T.textSub}}>{amber}</span></div>
          <div style={{display:"flex",alignItems:"center",gap:3}}><TrafficDot status="red" size={8}/><span style={{fontSize:11,color:T.textSub}}>{total-green-amber}</span></div>
        </div>
      </div>
      <div style={{height:6,background:T.border,borderRadius:3,overflow:"hidden"}}>
        <div style={{height:"100%",background:color,borderRadius:3,width:`${Math.round((green/Math.max(total,1))*100)}%`,transition:"width 0.3s"}}/>
      </div>
    </div>

    <div style={{flex:1,overflowY:"auto",paddingBottom:16}}>
      {/* Quick links */}
      <div style={{display:"flex",gap:8,margin:"12px 12px 4px",flexWrap:"wrap"}}>
        <button style={{flex:1,minWidth:100,padding:"9px 12px",background:"#fffbeb",border:"1px solid #fde68a",borderRadius:10,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center"}} onClick={()=>push({name:"classHWRecord",classInfo})}>
          <span style={{fontWeight:700,color:"#92400e",fontSize:13}}>📝 Homework</span><span style={{color:"#d97706"}}>›</span>
        </button>
        <button style={{flex:1,minWidth:100,padding:"9px 12px",background:`${color}12`,border:`1px solid ${color}40`,borderRadius:10,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center"}} onClick={()=>push({name:"sowOverview",classInfo})}>
          <span style={{fontWeight:700,color,fontSize:13}}>📋 Scheme of Work</span><span style={{color}}>›</span>
        </button>

      </div>
      <div style={{display:"flex",gap:8,margin:"0 12px 4px"}}>
        <PremiumBtn style={{flex:1,padding:"8px 10px",background:T.surface2,border:`1px solid ${T.border}`,borderRadius:10,cursor:"pointer",fontSize:12,fontWeight:700,color:T.textSub,position:"relative"}}
          onClick={()=>{
            // Build all occurrences for this class to export
            if(!schoolData?.termStart){alert("Set up term dates first.");return;}
            const occs=[];
            classInfo.slots.forEach(({key,dayNum,period,lesson})=>{
              const dates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]);
              dates.forEach(date=>{
                const noteKey=`${key}_${date}`;
                occs.push({key,date,period,lesson,note:notes[noteKey]||notes[key]||{}});
              });
            });
            occs.sort((a,b)=>a.date.localeCompare(b.date)||timeToMins(a.period.start)-timeToMins(b.period.start));
            exportBulkClass(classInfo,occs,getTemplate,customTemplates,notes);
          }}
          title="Export all lesson plans as JSON"
        >📤 Export All</PremiumBtn>
        <PremiumBtn style={{flex:1,padding:"8px 10px",background:T.surface2,border:`1px solid ${T.border}`,borderRadius:10,cursor:"pointer",fontSize:12,fontWeight:700,color:T.textSub,position:"relative"}}
          onClick={()=>{
            const inp=document.createElement("input");
            inp.type="file";inp.accept=".json";
            inp.onchange=e=>{
              const file=e.target.files[0];if(!file)return;
              const r=new FileReader();
              r.onload=ev=>{
                try{
                  let data=JSON.parse(ev.target.result);
                  if(!Array.isArray(data))data=[data];
                  setImportModal({entries:data});
                }catch{alert("Invalid JSON file.");}
              };
              r.readAsText(file);
            };
            inp.click();
          }}
          title="Import filled lesson plans from JSON"
        >📥 Import Plans</PremiumBtn>
      </div>

      {/* Current unit section — show only the active/current unit */}
      {(()=>{
        if(classUnits.length===0)return null;
        const today=todayISO();
        // Find current unit: today falls within its date range
        let currentUnit=classUnits.find(u=>u.dateStart&&u.dateEnd&&today>=u.dateStart&&today<=u.dateEnd);
        // If none current, find next upcoming unit
        if(!currentUnit){
          const upcoming=classUnits.filter(u=>u.dateStart&&u.dateStart>today).sort((a,b)=>a.dateStart.localeCompare(b.dateStart));
          currentUnit=upcoming[0]||null;
        }
        // If still none (all past or no dates), show most recent
        if(!currentUnit){
          const sorted=classUnits.filter(u=>u.dateStart).sort((a,b)=>b.dateStart.localeCompare(a.dateStart));
          currentUnit=sorted[0]||classUnits[0];
        }
        if(!currentUnit)return null;

        const unit=currentUnit;
        const isCurrent=unit.dateStart&&unit.dateEnd&&today>=unit.dateStart&&today<=unit.dateEnd;
        const isUpcoming=unit.dateStart&&unit.dateStart>today;
        const unitSlots=classInfo.slots.filter(s=>unit.lessonKeys?.some(lk=>lk===s.key||lk.startsWith(s.key+"_")));
        const uGreen=unitSlots.filter(s=>planStatus(notes[s.key])==="green").length;
        const uTotal=unitSlots.length;
        const statusInfo=UNIT_STATUS.find(s=>s.id===unit.status)||UNIT_STATUS[0];

        return<>
          <div style={{padding:"8px 12px 4px",fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span>{isCurrent?"Current Unit":isUpcoming?"Next Unit":"Latest Unit"}</span>
            <button style={{background:"none",border:"none",fontSize:11,color:T.accent,fontWeight:700,cursor:"pointer",padding:0}} onClick={()=>push({name:"sowOverview",classInfo})}>
              View all {classUnits.length} units →
            </button>
          </div>
          <div style={{margin:"0 12px 8px",background:T.surface,borderRadius:12,border:`1.5px solid ${isCurrent?unit.color||color:T.border}`,overflow:"hidden",cursor:"pointer"}} onClick={()=>push({name:"sowOverview",classInfo})}>
            <div style={{borderLeft:`5px solid ${unit.color||color}`,padding:"12px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2}}>
                    {isCurrent&&<span style={{fontSize:9,fontWeight:800,background:unit.color||color,color:"white",padding:"1px 6px",borderRadius:6}}>NOW</span>}
                    {isUpcoming&&<span style={{fontSize:9,fontWeight:800,background:"#e0f2fe",color:"#0369a1",padding:"1px 6px",borderRadius:6}}>UPCOMING</span>}
                    {unit.subdivisionType&&<span style={{fontSize:10,fontWeight:800,color:unit.color||color,background:`${unit.color||color}15`,padding:"1px 7px",borderRadius:8}}>{unit.subdivisionType}</span>}
                    <div style={{fontWeight:800,fontSize:15,color:T.text}}>{unit.title}</div>
                  </div>
                  {unit.dateStart&&<div style={{fontSize:11,color:T.textSub,marginTop:2}}>📅 {formatDate(unit.dateStart)}{unit.dateEnd?` → ${formatDate(unit.dateEnd)}`:""}</div>}
                  {unit.outcomes&&<div style={{fontSize:12,color:T.textSub,marginTop:4,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:220}}>{unit.outcomes}</div>}
                </div>
                <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,marginLeft:8}}>
                  <div style={{fontSize:10,fontWeight:800,padding:"2px 8px",borderRadius:10,background:`${statusInfo.color}20`,color:statusInfo.color}}>{statusInfo.label}</div>
                  <div style={{fontSize:10,color:T.textHint}}>{uTotal} lesson{uTotal!==1?"s":""}</div>
                </div>
              </div>
              {uTotal>0&&<div style={{marginTop:8,height:4,background:T.border,borderRadius:2,overflow:"hidden"}}>
                <div style={{height:"100%",background:unit.color||color,borderRadius:2,width:`${Math.round((uGreen/Math.max(uTotal,1))*100)}%`}}/>
              </div>}
            </div>
          </div>
        </>;
      })()}

      {/* Lesson list — unassigned or all if no units */}
      <div style={{padding:"8px 12px 0",fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase"}}>{classUnits.length>0?"Unassigned Lessons":"Lesson-by-Lesson"}</div>
      {(classUnits.length>0?unassigned:classInfo.slots).map(({key,dayNum,period,lesson})=>{
        const note=notes[key]||{};
        // Check any date-specific notes too
        const allDates=schoolData?.termStart?getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]):[];
        const nextDate=allDates.find(d=>d>=todayISO())||allDates[allDates.length-1]||null;
        const dateNoteKey=nextDate?`${key}_${nextDate}`:key;
        const dateNote=notes[dateNoteKey]||note;
        const hasNote=!!(dateNote.objective||dateNote.materials||dateNote.starter||note.objective||note.materials||note.starter);
        const today=todayISO();
        const isToday=nextDate&&nextDate===today;
        const isPast=nextDate&&nextDate<today;
        // Find next upcoming HW due date across all date-specific notes for this slot
        const hwEntries=allDates.map(d=>{
          const n=notes[`${key}_${d}`]||{};
          const hw=n.homework||note.homework;
          return hw&&hw.title?{hw,date:d}:null;
        }).filter(Boolean);
        const nextHW=hwEntries.find(e=>e.hw.dueDate>=today)||null;
        const overdueHW=hwEntries.filter(e=>e.hw.dueDate&&e.hw.dueDate<today).length;
        const isHWOverdue=overdueHW>0;

        return<div key={key} style={{margin:"8px 12px 0",background:T.surface,borderRadius:10,border:`1px solid ${isHWOverdue?"#fecaca":T.border}`,overflow:"hidden",boxShadow:"0 1px 3px rgba(0,0,0,0.04)"}} onClick={()=>push({name:"planPage",key,period,lesson})}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 14px",cursor:"pointer",borderLeft:`4px solid ${hasNote?"#16a34a":color}`}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:hasNote?"#16a34a":T.border,flexShrink:0}}/>
                <div style={{fontWeight:700,fontSize:14,color:T.text}}>{dayLabel(dayNum-1)} · {period.label}</div>
              </div>
              <div style={{fontSize:12,color:T.textSub,marginTop:2,marginLeft:16}}>{period.start}–{period.end}</div>
              {nextDate&&<div style={{fontSize:11,color:isToday?"#16a34a":isPast?T.textHint:T.accent,fontWeight:isToday?700:400,marginTop:2,marginLeft:16}}>
                📅 {formatDate(nextDate)}{isToday?" · Today":""}
              </div>}
              {(dateNote.objective||note.objective)&&<div style={{fontSize:11,color:T.textSub,marginTop:4,marginLeft:16,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:240}}>
                🎯 {dateNote.objective||note.objective}
              </div>}
              {nextHW&&<div style={{fontSize:11,marginTop:4,marginLeft:16,display:"flex",alignItems:"center",gap:4}}>
                <span style={{color:nextHW.hw.dueDate<today?"#dc2626":"#d97706",fontWeight:700}}>📝 HW due: {formatDate(nextHW.hw.dueDate)}</span>
                {nextHW.hw.dueDate<today&&<span style={{fontSize:9,fontWeight:800,background:"#fee2e2",color:"#dc2626",padding:"1px 5px",borderRadius:4}}>OVERDUE</span>}
              </div>}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              {isHWOverdue&&<div style={{background:"#fee2e2",color:"#dc2626",fontSize:10,fontWeight:800,padding:"2px 6px",borderRadius:4}}>⚠</div>}
              <TrafficDot status={planStatus(dateNote&&(dateNote.objective||dateNote.materials||dateNote.starter)?dateNote:note)} size={10}/>
              <div style={{color:T.textHint,fontSize:16}}>›</div>
            </div>
          </div>
        </div>;
      })}
    </div>
  </div>;
}

// ── CLASS HW RECORD ───────────────────────────────────────────────────────────
function ClassHWRecord({classInfo,notes,setNotes,T,fs,getLessonColor,getClassColor,dayLabel,pop}){
  const cc=getClassColor({className:classInfo.className});
  const color=cc;
  const labelColor=intensify(cc);
  const today=todayISO();
  const hwItems=classInfo.slots.map(({key,dayNum,period})=>{const hw=(notes[key]||{}).homework;if(!hw||!hw.title)return null;return{key,dayNum,period,hw};}).filter(Boolean).sort((a,b)=>(a.hw.dueDate||"").localeCompare(b.hw.dueDate||""));
  const upcoming=hwItems.filter(x=>x.hw.dueDate>today);
  const overdue=hwItems.filter(x=>x.hw.dueDate<=today);

  const HWRow=({item})=>{
    const{key,dayNum,period,hw}=item;
    const isOverdue=hw.dueDate<=today;
    return<div style={{background:T.surface2,borderRadius:10,padding:"12px 14px",marginBottom:8,border:`1px solid ${isOverdue?"#fecaca":T.border}`}}>
      <div style={{fontWeight:700,fontSize:14,color:isOverdue?"#dc2626":T.text}}>{hw.title||"Untitled"}</div>
      {hw.description&&<div style={{fontSize:12,color:T.textSub,marginTop:2}}>{hw.description}</div>}
      <div style={{fontSize:12,color:T.textHint,marginTop:4}}>{dayLabel(dayNum-1)} · {period.label}</div>
      {hw.assignedDate&&<div style={{fontSize:11,color:T.textHint}}>Set: {hw.assignedDate}</div>}
      {hw.dueDate&&<div style={{fontSize:12,fontWeight:700,marginTop:2,color:isOverdue?"#dc2626":"#16a34a"}}>Due: {formatDate(hw.dueDate)}</div>}
    </div>;
  };

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <div style={{background:T.primary,color:"white",padding:"14px 16px"}}>
      <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700,marginBottom:10}} onClick={pop}>← Back</button>
      <div style={{fontSize:20*fs,fontWeight:800}}>{classInfo.className} · Homework</div>
      <div style={{fontSize:13,opacity:0.8,marginTop:2}}>{classInfo.subject}</div>
    </div>
    <div style={{background:T.surface,padding:"10px 16px",borderBottom:`1px solid ${T.border}`,display:"flex"}}>
      {[{label:"Total",val:hwItems.length,c:T.text},{label:"Overdue",val:overdue.length,c:overdue.length>0?"#dc2626":T.textHint},{label:"Upcoming",val:upcoming.length,c:T.text}].map((s,i)=>(
        <div key={i} style={{flex:1,textAlign:"center",borderRight:i<2?`1px solid ${T.border}`:"none"}}><div style={{fontSize:20,fontWeight:800,color:s.c}}>{s.val}</div><div style={{fontSize:10,color:T.textHint,textTransform:"uppercase",letterSpacing:0.3}}>{s.label}</div></div>
      ))}
    </div>
    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 24px"}}>
      {hwItems.length===0&&<div style={{textAlign:"center",padding:"40px 20px",color:T.textHint,lineHeight:1.8}}><div style={{fontSize:40,marginBottom:12}}>📝</div><div>No homework set yet.</div></div>}
      {overdue.length>0&&<><div style={{fontSize:12,fontWeight:800,color:"#dc2626",padding:"8px 0 6px",textTransform:"uppercase",letterSpacing:0.5}}>⚠ Overdue</div>{overdue.map((item,i)=><HWRow key={i} item={item}/>)}</>}
      {upcoming.length>0&&<><div style={{fontSize:12,fontWeight:800,color:T.textSub,padding:"8px 0 6px",textTransform:"uppercase",letterSpacing:0.5}}>📅 Upcoming</div>{upcoming.map((item,i)=><HWRow key={i} item={item}/>)}</>}
    </div>
  </div>;
}

// ── GENERAL SETUP ─────────────────────────────────────────────────────────────
function GeneralSetup({T,fs,settings,onSave,onOpenSchool,onBack,setShowOnboarding}){
  const[form,setForm]=useState({alarmSound:"handbell",alarmVolume:0.6,...settings});
  const fileRef=useRef();
  const handlePhoto=e=>{const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=ev=>setForm(f=>({...f,teacherPhoto:ev.target.result}));r.readAsDataURL(file);};
  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <PageHeader title="General Setup" T={T} onBack={onBack}/>
    <div style={{flex:1,overflowY:"auto",padding:"0 16px 32px"}}>
      <Card T={T} title="Your Profile">
        <Lbl T={T}>Teacher Name</Lbl><input style={Inp(T)} value={form.teacherName} onChange={e=>setForm(f=>({...f,teacherName:e.target.value}))} placeholder="e.g. Ms Smith"/>
        <Lbl T={T}>Profile Photo</Lbl>
        <div style={{display:"flex",alignItems:"center",gap:12,marginTop:4}}>
          {<img src={form.teacherPhoto||DEFAULT_TEACHER_IMAGE} alt="" style={{width:64,height:64,borderRadius:"50%",objectFit:"cover"}}/>}
          <button style={OutBtn(T)} onClick={()=>fileRef.current.click()}>{form.teacherPhoto?"Change":"Upload Photo"}</button>
          {form.teacherPhoto&&<button style={{...OutBtn(T),color:"#dc2626",borderColor:"#fca5a5"}} onClick={()=>setForm(f=>({...f,teacherPhoto:null}))}>Remove</button>}
          <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handlePhoto}/>
        </div>
      </Card>

      <Card T={T} title="Appearance">
        <Lbl T={T}>Font Size</Lbl>
        <div style={{display:"flex",gap:8,marginTop:4}}>{["small","medium","large"].map(s=><button key={s} style={{flex:1,padding:"8px 4px",borderRadius:8,border:`1.5px solid ${form.fontSize===s?T.accent:T.border}`,background:form.fontSize===s?`${T.accent}20`:"transparent",color:form.fontSize===s?T.accent:T.text,fontWeight:700,cursor:"pointer",fontSize:12,textTransform:"capitalize"}} onClick={()=>setForm(f=>({...f,fontSize:s}))}>{s}</button>)}</div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:16}}><div><div style={{fontWeight:700,fontSize:14}}>Dark Mode</div><div style={{fontSize:12,color:T.textSub}}>Switch to dark theme</div></div><Toggle value={form.darkMode} onChange={v=>setForm(f=>({...f,darkMode:v}))} accent={T.accent}/></div>
      </Card>

      <Card T={T} title="Lesson Countdown">
        <div style={{fontSize:13,color:T.textSub,marginBottom:12}}>Set when the countdown changes colour.</div>
        <div style={{display:"flex",gap:12}}>
          <div style={{flex:1}}><Lbl T={T}>🟡 Amber (mins before end)</Lbl><input style={Inp(T)} type="number" min={1} max={30} value={form.warn1Mins} onChange={e=>setForm(f=>({...f,warn1Mins:Number(e.target.value)}))}/></div>
          <div style={{flex:1}}><Lbl T={T}>🔴 Red (mins before end)</Lbl><input style={Inp(T)} type="number" min={1} max={30} value={form.warn2Mins} onChange={e=>setForm(f=>({...f,warn2Mins:Number(e.target.value)}))}/></div>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12,paddingTop:12,borderTop:`1px solid ${T.border}`}}>
          <div><div style={{fontWeight:700,fontSize:14}}>Sound Alarm</div><div style={{fontSize:12,color:T.textSub}}>Play a tone near end of lesson</div></div>
          <Toggle value={form.alarmEnabled} onChange={v=>setForm(f=>({...f,alarmEnabled:v}))} accent={T.accent}/>
        </div>
        {form.alarmEnabled&&<>
          <Lbl T={T}>🔔 Sound alarm (mins before end)</Lbl>
          <input style={Inp(T)} type="number" min={1} max={30} value={form.alarmMins} onChange={e=>setForm(f=>({...f,alarmMins:Number(e.target.value)}))}/>
          <Lbl T={T}>Alarm Sound</Lbl>
          <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:4}}>
            {ALARM_TYPES.map(a=>(
              <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 12px",borderRadius:10,border:`1.5px solid ${form.alarmSound===a.id?T.accent:T.border}`,background:form.alarmSound===a.id?`${T.accent}10`:"transparent",cursor:"pointer"}} onClick={()=>setForm(f=>({...f,alarmSound:a.id}))}>
                <span style={{fontWeight:form.alarmSound===a.id?700:400,color:form.alarmSound===a.id?T.accent:T.text,fontSize:14}}>{a.label}</span>
                <button style={{background:T.surface2,border:`1px solid ${T.border}`,borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12,fontWeight:700,color:T.textSub}} onClick={e=>{e.stopPropagation();playAlarm(a.id,form.alarmVolume??0.6);}}>▶ Test</button>
              </div>
            ))}
          </div>
          <Lbl T={T}>Volume</Lbl>
          <div style={{display:"flex",alignItems:"center",gap:12,marginTop:6}}>
            <span style={{fontSize:14}}>🔈</span>
            <input type="range" min={0} max={1} step={0.05} value={form.alarmVolume??0.6} onChange={e=>setForm(f=>({...f,alarmVolume:Number(e.target.value)}))} style={{flex:1}}/>
            <span style={{fontSize:14}}>🔊</span>
            <span style={{fontSize:13,fontWeight:700,color:T.textSub,minWidth:32}}>{Math.round((form.alarmVolume??0.6)*100)}%</span>
          </div>
        </>}
      </Card>

      <Card T={T} title="School Timetable">
        <p style={{color:T.textSub,fontSize:13,margin:"0 0 12px"}}>Manage your school periods, cycle, and term dates.</p>
        <button style={{...Btn(T.accent),width:"100%"}} onClick={onOpenSchool}>School Data Setup</button>
      </Card>

      <button style={{...Btn("#1e3a5f"),width:"100%",marginTop:16}} onClick={()=>onSave(form)}>Save Settings</button>

      {/* Getting Started shortcut */}
      <button style={{width:"100%",marginTop:10,padding:"10px",background:"none",border:`1px solid ${T.border}`,borderRadius:10,cursor:"pointer",color:T.textSub,fontSize:13,fontWeight:600}} onClick={()=>{if(setShowOnboarding){setShowOnboarding(true);localStorage.removeItem("tpa_onboarding_done");}onBack();}}>
        📋 Show Getting Started checklist
      </button>
    </div>
  </div>;
}

// ── SCHOOL SETUP ──────────────────────────────────────────────────────────────
function SchoolSetup({T,fs,structure,schoolData,onSaveStructure,onSaveSchoolData,onBack,setNotes,setTimetable,setSettings}){
  const[st,setSt]=useState(JSON.parse(JSON.stringify(structure)));
  const[sd,setSd]=useState({...schoolData});
  const[warn,setWarn]=useState(false);
  const[labelDlg,setLabelDlg]=useState(false);
  const[rolloverDlg,setRolloverDlg]=useState(false);
  const[newH,setNewH]=useState({label:"",start:"",end:""});
  const updateP=(i,f,v)=>{const p=[...st.periods];p[i]={...p[i],[f]:v};setSt(s=>({...s,periods:p}));};
  const addP=()=>{const last=st.periods[st.periods.length-1];setSt(s=>({...s,periods:[...s.periods,{id:`p${Date.now()}`,label:`Period ${s.periods.filter(p=>p.type==="lesson").length+1}`,start:last?.end||"09:00",end:"09:45",type:"lesson"}]}));};
  const removeP=i=>setSt(s=>({...s,periods:s.periods.filter((_,j)=>j!==i)}));
  const dl=i=>(st.dayLabels&&st.dayLabels[i])||`Day ${i+1}`;
  const handleCycle=v=>{const n=Number(v);setSt(s=>({...s,cycleLength:n,dayLabels:[]}));if(n===5||n===10)setLabelDlg(true);};

  // ── Change 1: after save, go to General Settings (onBack goes to "general") ──
  const doSave=()=>{onSaveStructure(st);onSaveSchoolData({...sd,saved:true});setWarn(false);onBack();};

  // ── Cycle-only export/import ──────────────────────────────────────────────────
  const exportCycle=()=>{
    const b=new Blob([JSON.stringify({...st,_exportType:"cycle"},null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(b);
    a.download=`${(st.name||"school").replace(/\s+/g,"_")}_cycle.json`;a.click();
  };
  // ── Shared smart import handler — works for both buttons ─────────────────────
  // Detects file type and loads whatever is available, reporting clearly
  const handleImportFile=(e)=>{
    const file=e.target.files[0];if(!file)return;
    const r=new FileReader();
    r.onload=ev=>{
      try{
        const d=JSON.parse(ev.target.result);
        const loaded=[];
        if(d._exportType==="fullSchoolData"&&d.structure&&d.schoolData){
          // Full export file
          setSt(d.structure);setSd(d.schoolData);
          loaded.push("✓ Cycle structure (periods, day labels)");
          if(d.schoolData.termStart)loaded.push("✓ Term dates");
          if(d.schoolData.holidays?.length>0)loaded.push(`✓ ${d.schoolData.holidays.length} holiday period(s)`);
        } else if(d.periods&&d.cycleLength){
          // Cycle-only file
          setSt(d);
          loaded.push("✓ Cycle structure (periods, day labels)");
          loaded.push("ℹ Term dates not found in file — enter manually");
        } else {
          alert("Invalid file — not a recognised TeacherPA export.");return;
        }
        alert("Imported successfully:\n\n"+loaded.join("\n")+"\n\nReview the data below and press Save to confirm.");
      }catch{alert("Cannot read file — please check it is a valid JSON export.");}
    };
    r.readAsText(file);
    // Reset input so same file can be re-imported if needed
    e.target.value="";
  };

  // ── Full school data export ────────────────────────────────────────────────────
  const exportAll=()=>{
    const data={_exportType:"fullSchoolData",structure:st,schoolData:{...sd}};
    const b=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(b);
    a.download=`${(st.name||"school").replace(/\s+/g,"_")}_full.json`;a.click();
  };
  const exportCycleOnly=()=>{
    const b=new Blob([JSON.stringify({...st,_exportType:"cycle"},null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(b);
    a.download=`${(st.name||"school").replace(/\s+/g,"_")}_cycle.json`;a.click();
  };

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <PageHeader title="School Data Setup" T={T} onBack={onBack}/>
    <div style={{flex:1,overflowY:"auto",padding:"0 16px 32px"}}>

      {/* Timetable Structure */}
      <Card T={T} title="Timetable Structure">
        <Lbl T={T}>School Name</Lbl><input style={Inp(T)} value={st.name} onChange={e=>setSt(s=>({...s,name:e.target.value}))}/>
        <Lbl T={T}>Cycle Length</Lbl>
        <select style={Inp(T)} value={st.cycleLength} onChange={e=>handleCycle(e.target.value)}>{[5,6,7,8,9,10].map(n=><option key={n} value={n}>{n} days</option>)}</select>
        <Lbl T={T}>Day Labels</Lbl>
        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:4}}>
          {Array.from({length:st.cycleLength},(_,i)=>(
            <div key={i} style={{
              padding:"5px 12px",fontSize:12,fontWeight:700,
              background:T.surface2,border:`1px solid ${T.border}`,
              borderRadius:20,color:T.textSub,
              userSelect:"none",letterSpacing:0.2
            }}>{dl(i)}</div>
          ))}
        </div>
        {(st.cycleLength===5||st.cycleLength===10)&&<button style={{...OutBtn(T),marginTop:8,fontSize:12}} onClick={()=>setLabelDlg(true)}>✏️ Edit day names</button>}
      </Card>

      {/* Periods */}
      <Card T={T} title="Periods">
        {st.periods.map((p,i)=><div key={p.id} style={{display:"flex",gap:5,alignItems:"center",marginBottom:6}}><input style={{...Inp(T),flex:2,marginTop:0}} value={p.label} onChange={e=>updateP(i,"label",e.target.value)} placeholder="Label"/><select style={{...Inp(T),flex:1,marginTop:0}} value={p.type} onChange={e=>updateP(i,"type",e.target.value)}><option value="lesson">Lesson</option><option value="break">Break</option></select><input style={{...Inp(T),flex:1,marginTop:0}} type="time" value={p.start} onChange={e=>updateP(i,"start",e.target.value)}/><input style={{...Inp(T),flex:1,marginTop:0}} type="time" value={p.end} onChange={e=>updateP(i,"end",e.target.value)}/><button style={{background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:8,padding:"6px 8px",cursor:"pointer",fontSize:13,flexShrink:0}} onClick={()=>removeP(i)}>✕</button></div>)}
        <button style={{...OutBtn(T),marginTop:4}} onClick={addP}>+ Add Period</button>
        {/* Cycle-only export/import */}
        <div style={{marginTop:12,padding:"10px 12px",background:T.surface2,borderRadius:8,border:`1px solid ${T.border}`}}>
          <div style={{fontSize:11,color:T.textHint,marginBottom:8}}>📋 Exports cycle structure only (periods, day labels, cycle length)</div>
          <div style={{display:"flex",gap:8}}>
            <button style={{...OutBtn(T),flex:1,justifyContent:"center",fontSize:12}} onClick={exportCycleOnly}>⬇ Export Cycle</button>
            <label style={{...OutBtn(T),flex:1,justifyContent:"center",cursor:"pointer",fontSize:12}}>⬆ Import<input type="file" accept=".json" style={{display:"none"}} onChange={handleImportFile}/></label>
          </div>
        </div>
      </Card>

      {/* Term Dates */}
      <Card T={T} title="Term Dates">
        <div style={{display:"flex",gap:12}}><div style={{flex:1}}><Lbl T={T}>Start</Lbl><input style={Inp(T)} type="date" value={sd.termStart} onChange={e=>setSd(d=>({...d,termStart:e.target.value}))}/></div><div style={{flex:1}}><Lbl T={T}>End</Lbl><input style={Inp(T)} type="date" value={sd.termEnd} onChange={e=>setSd(d=>({...d,termEnd:e.target.value}))}/></div></div>
      </Card>

      {/* Holidays */}
      <Card T={T} title="Holidays">
        {(sd.holidays||[]).map(h=><div key={h.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:T.surface2,borderRadius:8,padding:"8px 12px",marginBottom:6}}><div><div style={{fontWeight:700,fontSize:13,color:T.text}}>{h.label}</div><div style={{fontSize:12,color:T.textSub}}>{h.start}{h.end&&h.end!==h.start?` → ${h.end}`:""}</div></div><button style={{background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:6,padding:"4px 8px",cursor:"pointer",fontSize:12}} onClick={()=>setSd(d=>({...d,holidays:d.holidays.filter(x=>x.id!==h.id)}))}>Remove</button></div>)}
        <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}><input style={{...Inp(T),flex:2,minWidth:100,marginTop:0}} placeholder="Label" value={newH.label} onChange={e=>setNewH(h=>({...h,label:e.target.value}))}/><input style={{...Inp(T),flex:1,minWidth:100,marginTop:0}} type="date" value={newH.start} onChange={e=>setNewH(h=>({...h,start:e.target.value}))}/><input style={{...Inp(T),flex:1,minWidth:90,marginTop:0}} type="date" value={newH.end} onChange={e=>setNewH(h=>({...h,end:e.target.value}))}/><button style={{...Btn(T.accent),padding:"8px 12px"}} onClick={()=>{if(!newH.label||!newH.start)return;setSd(d=>({...d,holidays:[...(d.holidays||[]),{...newH,id:Date.now()}]}));setNewH({label:"",start:"",end:""});}}>+ Add</button></div>
        {/* Full school data export/import */}
        <div style={{marginTop:14,padding:"10px 12px",background:T.surface2,borderRadius:8,border:`1px solid ${T.border}`}}>
          <div style={{fontSize:11,color:T.textHint,marginBottom:8}}>🏫 Exports all school data (cycle + term dates + holidays)</div>
          <div style={{display:"flex",gap:8}}>
            <button style={{...OutBtn(T),flex:1,justifyContent:"center",fontSize:12}} onClick={exportAll}>⬇ Export All</button>
            <label style={{...OutBtn(T),flex:1,justifyContent:"center",cursor:"pointer",fontSize:12}}>⬆ Import<input type="file" accept=".json" style={{display:"none"}} onChange={handleImportFile}/></label>
          </div>
        </div>
      </Card>

      {/* Currently Saved summary */}
      {schoolData.saved&&<Card T={T} title="Currently Saved"><div style={{fontSize:13,color:T.textSub,lineHeight:1.8}}><div>📅 {schoolData.termStart} → {schoolData.termEnd}</div><div>🔄 {structure.cycleLength}-day cycle · {structure.periods.filter(p=>p.type==="lesson").length} lesson periods</div>{(schoolData.holidays||[]).length>0&&<div>🏖 {schoolData.holidays.length} holiday period(s)</div>}</div></Card>}

      <button style={{...Btn("#1e3a5f"),width:"100%",marginTop:16}} onClick={()=>schoolData.saved?setWarn(true):doSave()}>{schoolData.saved?"Update School Data":"Save & Continue →"}</button>

      {/* End of Term Rollover — below save button, less prominent */}
      {schoolData.saved&&<div style={{marginTop:12,padding:"12px 16px",background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:12}}>
        <div style={{fontWeight:700,fontSize:14,color:"#1d4ed8",marginBottom:4}}>🔄 End of Term Rollover</div>
        <div style={{fontSize:12,color:"#3b82f6",marginBottom:10}}>Start a new term — keep your timetable and cycle, enter new dates.</div>
        <button style={{...Btn("#1d4ed8"),width:"100%"}} onClick={()=>setRolloverDlg(true)}>Start New Term →</button>
      </div>}

      {/* ── TEST PHASE ONLY ── */}
      <div style={{marginTop:20,padding:"14px 16px",background:"#fef9c3",border:"2px dashed #fde047",borderRadius:12}}>
        <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}>
          <span style={{fontSize:14}}>🧪</span>
          <div style={{fontWeight:800,fontSize:13,color:"#854d0e"}}>Test Phase Tools</div>
          <div style={{fontSize:10,color:"#a16207",background:"#fef08a",padding:"1px 7px",borderRadius:10,fontWeight:700}}>REMOVE BEFORE LAUNCH</div>
        </div>
        <div style={{fontSize:12,color:"#92400e",marginBottom:10}}>Load a sample British secondary school timetable and lesson plans so you can explore all features immediately.</div>
        <div style={{display:"flex",gap:8}}>
          <button style={{flex:2,padding:"10px",background:"#166534",color:"white",border:"none",borderRadius:10,fontWeight:800,fontSize:13,cursor:"pointer"}}
            onClick={()=>{
              if(window.confirm("Load demo data? This will overwrite any existing school data, timetable and notes.")){
                loadDemoData(onSaveStructure,setTimetable,setNotes,onSaveSchoolData,setSettings);
                onBack();
              }
            }}>
            📚 Load Demo Data
          </button>
          <button style={{flex:1,padding:"10px",background:"#7f1d1d",color:"white",border:"none",borderRadius:10,fontWeight:800,fontSize:13,cursor:"pointer"}}
            onClick={()=>{
              if(window.confirm("Purge ALL app data? This cannot be undone.")){
                purgeAllData();
                window.location.reload();
              }
            }}>
            🗑 Purge All
          </button>
        </div>
      </div>
    </div>

    {/* Auto-fill label dialog */}
    {labelDlg&&<BModal title="Auto-fill Day Names" T={T} onClose={()=>setLabelDlg(false)}>
      <p style={{color:T.textSub,fontSize:13,marginBottom:14}}>Choose label style for your {st.cycleLength}-day cycle:</p>
      {/* 5-day options */}
      {st.cycleLength===5&&<>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginBottom:8}} onClick={()=>{setSt(s=>({...s,dayLabels:getDayLabels(5,"full")}));setLabelDlg(false);}}>Monday – Friday</button>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginBottom:8}} onClick={()=>{setSt(s=>({...s,dayLabels:getDayLabels(5,"short")}));setLabelDlg(false);}}>Mon – Fri (abbreviated)</button>
      </>}
      {/* 10-day options */}
      {st.cycleLength===10&&<>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginBottom:8}} onClick={()=>{setSt(s=>({...s,dayLabels:getDayLabels(10,"full")}));setLabelDlg(false);}}>Monday A–Friday B (full)</button>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginBottom:8}} onClick={()=>{setSt(s=>({...s,dayLabels:getDayLabels(10,"short")}));setLabelDlg(false);}}>Mon A–Fri B (abbreviated)</button>
      </>}
      {/* 6–9 day options */}
      {st.cycleLength>=6&&st.cycleLength<=9&&<>
        <div style={{fontSize:12,color:T.textSub,marginBottom:10}}>
          {`Preview: `}<strong>{"ABCDEFGHIJ".slice(0,st.cycleLength).split("").map(l=>`Day ${l}`).join(", ")}</strong>
        </div>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginBottom:8}} onClick={()=>{setSt(s=>({...s,dayLabels:getDayLabels(st.cycleLength,"dayLetter")}));setLabelDlg(false);}}>Day A, Day B … Day {"ABCDEFGHIJ"[st.cycleLength-1]}</button>
        <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginBottom:8}} onClick={()=>{setSt(s=>({...s,dayLabels:getDayLabels(st.cycleLength,"letter")}));setLabelDlg(false);}}>A, B … {"ABCDEFGHIJ"[st.cycleLength-1]} (letters only)</button>
      </>}
      <button style={{...OutBtn(T),width:"100%",justifyContent:"center"}} onClick={()=>setLabelDlg(false)}>Keep Day 1–{st.cycleLength}</button>
    </BModal>}

    {/* Rollover dialog */}
    {rolloverDlg&&<RolloverModal T={T} fs={fs} currentSd={sd} onConfirm={(newSd,keepPlans,keepTimetable)=>{
      // Apply new term dates immediately
      onSaveSchoolData({...newSd,saved:true});
      setSd(newSd);
      if(!keepTimetable){setTimetable({});}
      if(!keepPlans){setNotes({});}
      setRolloverDlg(false);
      onBack(); // go to General Settings
    }} onClose={()=>setRolloverDlg(false)}/>}

    {/* Update warning */}
    {warn&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000,padding:24}}><div style={{background:T.surface,borderRadius:16,padding:24,maxWidth:300,width:"100%"}}><div style={{fontSize:32,textAlign:"center",marginBottom:10}}>⚠️</div><div style={{fontWeight:800,fontSize:16,textAlign:"center",marginBottom:8,color:T.text}}>Change School Settings?</div><div style={{color:T.textSub,fontSize:13,textAlign:"center",marginBottom:20,lineHeight:1.6}}>You are about to overwrite your saved timetable for this term. Are you sure?</div><div style={{display:"flex",gap:10}}><button style={{...OutBtn(T),flex:1,justifyContent:"center"}} onClick={()=>setWarn(false)}>Cancel</button><button style={{...Btn("#dc2626"),flex:1}} onClick={doSave}>Yes, Update</button></div></div></div>}
  </div>;
}

// ── FLOATING SLOT CARD ───────────────────────────────────────────────────────
const SLOT_TYPES=[
  {id:"other",label:"Other",icon:"📌",color:"#94a3b8"},
  {id:"note",label:"Note",icon:"📝",color:"#f97316"},
];

function FloatingSlotCard({slotKey,period,dayNum,existingNote,T,fs,onSave,onClose,scheduleDate,setCoverModal,setMeetingModal}){
  const[form,setForm]=useState({
    type:existingNote?.type||null,
    note:existingNote?.note||"",
    className:existingNote?.className||"",
    subject:existingNote?.subject||"",
    room:existingNote?.room||"",
    label:existingNote?.label||"",
    icon:existingNote?.icon||"",
  });
  const[dirty,setDirty]=useState(false);

  useEffect(()=>{
    setForm({type:existingNote?.type||null,note:existingNote?.note||"",className:existingNote?.className||"",subject:existingNote?.subject||"",room:existingNote?.room||"",label:existingNote?.label||"",icon:existingNote?.icon||""});
    setDirty(false);
  },[slotKey]);

  const selected=SLOT_TYPES.find(t=>t.id===form.type);
  const isCover=form.type==="cover";
  const canSave=dirty&&form.type;

  const handleTypeSelect=(t)=>{
    setForm(f=>({...f,type:t.id,label:t.label,icon:t.icon}));
    setDirty(true);
  };

  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:500,padding:16}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:20,width:"100%",maxWidth:400,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 8px 32px rgba(0,0,0,0.2)"}}>

      {/* Header */}
      <div style={{background:T.surface2,borderBottom:`2px solid ${selected?selected.color:T.border}`,padding:"14px 18px",display:"flex",alignItems:"center",gap:10,borderRadius:"20px 20px 0 0"}}>
        <span style={{fontSize:22}}>{selected?selected.icon:"📋"}</span>
        <div style={{flex:1}}>
          <div style={{fontSize:11,fontWeight:800,color:selected?selected.color:T.textHint,letterSpacing:1,textTransform:"uppercase"}}>Empty Slot</div>
          <div style={{fontSize:17*fs,fontWeight:800,color:T.text}}>{period.label}</div>
          <div style={{fontSize:12,color:T.textSub}}>{period.start} – {period.end}</div>
        </div>
        <button style={{background:T.surface,border:"none",borderRadius:"50%",width:30,height:30,cursor:"pointer",fontSize:14,color:T.textSub}} onClick={onClose}>✕</button>
      </div>

      {/* Type selector */}
      <div style={{padding:"14px 18px 0"}}>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:10}}>What is this slot for?</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {SLOT_TYPES.map(t=>(
            <button key={t.id} onClick={()=>handleTypeSelect(t)} style={{padding:"10px 12px",borderRadius:12,border:`1.5px solid ${form.type===t.id?t.color:T.border}`,background:form.type===t.id?`${t.color}15`:"transparent",color:form.type===t.id?t.color:T.textSub,fontWeight:700,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",gap:6,textAlign:"left"}}>
              <span style={{fontSize:18}}>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick action buttons for cover + meeting */}
      <div style={{padding:"10px 18px 0",display:"flex",gap:8}}>
        <button style={{flex:1,padding:"9px 8px",background:"#fff7ed",border:"1.5px dashed #fdba74",borderRadius:10,cursor:"pointer",color:"#c2410c",fontWeight:700,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",gap:5}} onClick={()=>{onClose();setCoverModal&&setCoverModal({date:scheduleDate||todayISO(),period,cover:null});}}>
          🔄 Add Cover
        </button>
        <button style={{flex:1,padding:"9px 8px",background:"#eff6ff",border:"1.5px dashed #93c5fd",borderRadius:10,cursor:"pointer",color:"#1d4ed8",fontWeight:700,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",gap:5}} onClick={()=>{onClose();setMeetingModal&&setMeetingModal({date:scheduleDate||todayISO(),meeting:{id:`mtg_${Date.now()}`,title:"",startTime:period.start,endTime:period.end,location:"",notes:""}});}}>
          👥 Meeting
        </button>
      </div>

      {/* Cover lesson fields */}
      {isCover&&<div style={{padding:"12px 18px 0"}}>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Cover Details</div>
        <input style={{width:"100%",padding:"9px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text,marginBottom:8}} placeholder="Class (e.g. 10A)" value={form.className} onChange={e=>{setForm(f=>({...f,className:e.target.value}));setDirty(true);}}/>
        <input style={{width:"100%",padding:"9px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text,marginBottom:8}} placeholder="Subject (e.g. Maths)" value={form.subject} onChange={e=>{setForm(f=>({...f,subject:e.target.value}));setDirty(true);}}/>
        <input style={{width:"100%",padding:"9px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text}} placeholder="Room (e.g. B12)" value={form.room} onChange={e=>{setForm(f=>({...f,room:e.target.value}));setDirty(true);}}/>
      </div>}

      {/* Note field for non-cover types */}
      {form.type&&!isCover&&<div style={{padding:"12px 18px 0"}}>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>Note</div>
        <textarea style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text,resize:"vertical",minHeight:70}} value={form.note} onChange={e=>{setForm(f=>({...f,note:e.target.value}));setDirty(true);}} placeholder="Add a note..."/>
      </div>}

      {/* Actions */}
      <div style={{display:"flex",gap:8,padding:"14px 18px 18px"}}>
        {existingNote&&<button style={{flex:1,padding:"11px",background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:12,fontWeight:800,cursor:"pointer",fontSize:13}} onClick={()=>onSave(null)}>Clear</button>}
        <button style={{flex:2,padding:"12px",background:canSave?(selected?.color||"#3b82f6"):"#94a3b8",color:"white",border:"none",borderRadius:12,fontWeight:800,cursor:canSave?"pointer":"default",fontSize:14,transition:"background 0.2s"}} onClick={()=>{if(canSave)onSave(form);}}>
          {canSave?"Save":"Select a type first"}
        </button>
      </div>
    </div>
  </div>;
}

// ── FLOATING BREAK CARD ──────────────────────────────────────────────────────
function FloatingBreakCard({breakKey,period,dayNum,existingNote,schoolData,structure,T,fs,onSave,onClose,scheduleDate,setMeetingModal}){
  const isLunch=period.label.toLowerCase().includes("lunch");
  const[form,setForm]=useState({type:existingNote?.type||"free",note:existingNote?.note||""});
  const[dirty,setDirty]=useState(false);
  const[recurOpen,setRecurOpen]=useState(false);
  const[recurMode,setRecurMode]=useState(null); // null | "daily" | "weekly" | "specific"
  const[specificDates,setSpecificDates]=useState([]);
  const[newDate,setNewDate]=useState("");

  useEffect(()=>{
    setForm({type:existingNote?.type||"free",note:existingNote?.note||""});
    setDirty(false);
    setRecurOpen(false);
    setRecurMode(null);
    setSpecificDates([]);
  },[breakKey]);

  const accentColor=isLunch?"#4F86C6":"#64748b";
  const bg=isLunch?"#eef2ff":"#f8fafc";
  const isNonFree=form.type!=="free";

  // Compute extra keys for recurrence
  const computeExtraKeys=()=>{
    if(!recurMode||!schoolData?.termStart||!schoolData?.termEnd)return[];
    const termStart=parseLocalDate(schoolData.termStart);
    const termEnd=parseLocalDate(schoolData.termEnd);
    const today=todayISO();
    const holidayRanges=(schoolData.holidays||[]).map(h=>({s:parseLocalDate(h.start),e:parseLocalDate(h.end||h.start)}));
    const isHoliday=d=>{const dl=localISO(d);return holidayRanges.some(r=>dl>=localISO(r.s)&&dl<=localISO(r.e));};
    const cycleLen=structure.cycleLength;

    // DST-safe week number: count Mon→Mon transitions using date strings
    const weeksBetween=(a,b)=>{
      // Count how many Mondays are between termStart and date d (exclusive of start Mon if it is one)
      let count=0;
      const cur=new Date(a);
      cur.setDate(cur.getDate()+1); // start the day after termStart
      while(localISO(cur)<=localISO(b)){
        if(cur.getDay()===1)count++;
        cur.setDate(cur.getDate()+1);
      }
      return count;
    };

    // Given a calendar date, return its cycle day number (weekday-locked)
    const cycleDayForDate=(d)=>{
      const dow=d.getDay(); // 1=Mon...5=Fri
      if(dow===0||dow===6)return null; // weekend
      const dayInWeek=dow-1; // 0=Mon...4=Fri
      if(cycleLen<=5)return dayInWeek+1;
      // 10-day: even week = days 1-5, odd week = days 6-10
      const wNum=weeksBetween(termStart,d);
      return(wNum%2)*5+dayInWeek+1;
    };

    const keys=[];

    if(recurMode==="daily"){
      // Every school day from today onward (not past)
      let cur=new Date(termStart);
      while(localISO(cur)<=localISO(termEnd)){
        const iso=localISO(cur);
        if(iso>=today&&!isHoliday(cur)){
          const cd=cycleDayForDate(cur);
          if(cd!==null){
            const k=breakNoteKey(cd,period);
            if(k!==breakKey)keys.push(k);
          }
        }
        cur.setDate(cur.getDate()+1);
      }
    } else if(recurMode==="weekly"){
      // Same weekday as dayNum's actual weekday, from today onward
      // dayNum is a cycle day (1–cycleLen); we need its JS weekday
      // For <=5 day cycle: cycle day 1=Mon(1), 2=Tue(2)...5=Fri(5)
      // For 10-day cycle: days 1-5 = Mon-Fri week A, days 6-10 = Mon-Fri week B
      const targetDow=cycleLen<=5?dayNum:((dayNum-1)%5)+1; // 1=Mon...5=Fri
      let cur=new Date(termStart);
      // Advance to first occurrence of target weekday at/after today
      while(localISO(cur)<today||cur.getDay()!==targetDow){
        cur.setDate(cur.getDate()+1);
        if(localISO(cur)>localISO(termEnd))break;
      }
      // Now step weekly
      while(localISO(cur)<=localISO(termEnd)){
        const iso=localISO(cur);
        if(!isHoliday(cur)){
          const cd=cycleDayForDate(cur);
          if(cd!==null){
            const k=breakNoteKey(cd,period);
            if(k!==breakKey)keys.push(k);
          }
        }
        cur.setDate(cur.getDate()+7);
      }
    } else if(recurMode==="specific"){
      specificDates.forEach(iso=>{
        const d=parseLocalDate(iso);
        if(!d||isHoliday(d))return;
        const cd=cycleDayForDate(d);
        if(cd!==null){
          const k=breakNoteKey(cd,period);
          if(k!==breakKey)keys.push(k);
        }
      });
    }
    // Deduplicate
    return[...new Set(keys)];
  };

  const handleSave=()=>{
    if(!dirty)return;
    const extraKeys=recurMode?computeExtraKeys():null;
    onSave(form,extraKeys);
  };

  const recurCount=recurMode?computeExtraKeys().length:0;

  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:500,padding:16}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:20,width:"100%",maxWidth:420,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 8px 32px rgba(0,0,0,0.2)"}}>
      {/* Header */}
      <div style={{background:bg,borderBottom:`2px solid ${accentColor}`,padding:"14px 18px",display:"flex",alignItems:"center",gap:10,borderRadius:"20px 20px 0 0"}}>
        <span style={{fontSize:22}}>{isLunch?"🍽":"☕"}</span>
        <div style={{flex:1}}>
          <div style={{fontSize:11,fontWeight:800,color:accentColor,letterSpacing:1,textTransform:"uppercase"}}>{isLunch?"Lunch":"Break"}</div>
          <div style={{fontSize:18*fs,fontWeight:800,color:T.text}}>{period.label}</div>
          <div style={{fontSize:12,color:T.textSub}}>{period.start} – {period.end}</div>
        </div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:30,height:30,cursor:"pointer",fontSize:14,color:T.textSub}} onClick={onClose}>✕</button>
      </div>

      {/* Type selector */}
      <div style={{padding:"14px 18px 0"}}>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Type</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {BREAK_TYPES.map(bt=>(
            <button key={bt.id} onClick={()=>{setForm(f=>({...f,type:bt.id}));setDirty(true);}} style={{padding:"6px 12px",borderRadius:20,border:`1.5px solid ${form.type===bt.id?bt.color:T.border}`,background:form.type===bt.id?`${bt.color}18`:"transparent",color:form.type===bt.id?bt.color:T.textSub,fontWeight:700,fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:4}}>
              <span>{bt.icon}</span>{bt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Note field */}
      <div style={{padding:"12px 18px 0"}}>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>Note</div>
        <textarea
          style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text,resize:"vertical",minHeight:64}}
          value={form.note}
          onChange={e=>{setForm(f=>({...f,note:e.target.value}));setDirty(true);}}
          placeholder="Add a note..."
        />
      </div>

      {/* Schedule a Meeting shortcut */}
      <div style={{padding:"10px 18px 0"}}>
        <button style={{width:"100%",padding:"9px 12px",background:"#eff6ff",border:"1.5px dashed #93c5fd",borderRadius:10,cursor:"pointer",color:"#1d4ed8",fontWeight:700,fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",gap:6}} onClick={()=>{onClose();setMeetingModal&&setMeetingModal({date:scheduleDate||todayISO(),meeting:{id:`mtg_${Date.now()}`,title:"",startTime:period.start,endTime:period.end,location:"",notes:""}});}}>
          👥 Schedule a Meeting at this time
        </button>
      </div>

      {/* Recurrence — subtle, only shown when something is entered */}
      {(dirty||existingNote)&&<div style={{margin:"10px 18px 0",borderRadius:10,border:`1px solid ${T.border}`,overflow:"hidden"}}>
        <button style={{width:"100%",padding:"9px 14px",background:recurOpen?T.surface2:"transparent",border:"none",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",color:recurMode?accentColor:T.textSub,fontWeight:recurMode?700:400,fontSize:13}} onClick={()=>setRecurOpen(r=>!r)}>
          <span>{recurMode
            ?recurMode==="daily"?"🔁 Repeats daily"
            :recurMode==="weekly"?"🔁 Repeats weekly"
            :`🔁 Repeats on ${specificDates.length} specific date${specificDates.length!==1?"s":""}`
            :"🔁 Does this repeat?"}</span>
          <span style={{fontSize:11,color:T.textHint}}>{recurOpen?"▲":"▼"}</span>
        </button>

        {recurOpen&&<div style={{padding:"10px 14px",borderTop:`1px solid ${T.border}`,background:T.surface2}}>
          <div style={{fontSize:11,color:T.textSub,marginBottom:8}}>Apply this note to:</div>
          <div style={{display:"flex",flexDirection:"column",gap:6}}>
            {[
              {id:null,label:"This slot only",desc:""},
              {id:"daily",label:"Every school day",desc:"Applies to all days that have this break"},
              {id:"weekly",label:"Every week — same day",desc:"Same weekday, same break, all term"},
              {id:"specific",label:"Specific dates",desc:"Choose individual dates"},
            ].map(opt=>(
              <div key={String(opt.id)} onClick={()=>setRecurMode(opt.id)} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 10px",borderRadius:8,background:recurMode===opt.id?`${accentColor}15`:T.surface,border:`1px solid ${recurMode===opt.id?accentColor:T.border}`,cursor:"pointer"}}>
                <div style={{width:16,height:16,borderRadius:"50%",border:`2px solid ${recurMode===opt.id?accentColor:T.border}`,background:recurMode===opt.id?accentColor:"transparent",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
                  {recurMode===opt.id&&<div style={{width:6,height:6,borderRadius:"50%",background:"white"}}/>}
                </div>
                <div>
                  <div style={{fontSize:13,fontWeight:recurMode===opt.id?700:400,color:recurMode===opt.id?accentColor:T.text}}>{opt.label}</div>
                  {opt.desc&&<div style={{fontSize:11,color:T.textHint,marginTop:1}}>{opt.desc}</div>}
                </div>
              </div>
            ))}
          </div>

          {/* Specific date picker */}
          {recurMode==="specific"&&<div style={{marginTop:10}}>
            <div style={{display:"flex",gap:6,marginBottom:8}}>
              <input type="date" value={newDate} onChange={e=>setNewDate(e.target.value)}
                style={{flex:1,padding:"7px 10px",border:`1.5px solid ${T.border}`,borderRadius:8,fontSize:13,background:T.surface,color:T.text,outline:"none"}}
                min={schoolData?.termStart} max={schoolData?.termEnd}
              />
              <button style={{padding:"7px 14px",background:accentColor,color:"white",border:"none",borderRadius:8,fontWeight:700,fontSize:13,cursor:"pointer"}} onClick={()=>{if(newDate&&!specificDates.includes(newDate)){setSpecificDates(d=>[...d,newDate].sort());setNewDate("");}}}>+ Add</button>
            </div>
            {specificDates.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:5}}>
              {specificDates.map(d=>(
                <div key={d} style={{display:"flex",alignItems:"center",gap:4,background:T.surface,border:`1px solid ${T.border}`,borderRadius:16,padding:"3px 10px",fontSize:12}}>
                  <span style={{color:T.text}}>{formatDate(d)}</span>
                  <button style={{background:"none",border:"none",color:T.textHint,cursor:"pointer",fontSize:14,lineHeight:1,padding:0}} onClick={()=>setSpecificDates(ds=>ds.filter(x=>x!==d))}>✕</button>
                </div>
              ))}
            </div>}
          </div>}

          {/* Preview count */}
          {recurMode&&recurCount>0&&<div style={{marginTop:10,fontSize:12,color:accentColor,fontWeight:700}}>
            ✓ Will also apply to {recurCount} other slot{recurCount!==1?"s":""} this term
          </div>}
          {recurMode&&recurCount===0&&recurMode!=="specific"&&<div style={{marginTop:8,fontSize:12,color:T.textHint}}>
            No other matching slots found in this term.
          </div>}
        </div>}
      </div>}

      {/* Actions */}
      <div style={{display:"flex",gap:8,padding:"12px 18px 18px"}}>
        {existingNote&&<button style={{flex:1,padding:"11px",background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:12,fontWeight:800,cursor:"pointer",fontSize:13}} onClick={()=>onSave(null,null)}>Clear</button>}
        <button style={{flex:2,padding:"12px",background:dirty?accentColor:"#94a3b8",color:"white",border:"none",borderRadius:12,fontWeight:800,cursor:dirty?"pointer":"default",fontSize:14,transition:"background 0.2s"}} onClick={handleSave}>
          {dirty
            ?(recurMode&&recurCount>0?`Save to ${recurCount+1} slots`:"Save Note")
            :"No changes"}
        </button>
      </div>
    </div>
  </div>;
}

// ── Shared UI ─────────────────────────────────────────────────────────────────
function BModal({title,children,T,onClose}){return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:1000}} onClick={e=>e.target===e.currentTarget&&onClose()}><div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"90vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.15)"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`}}><div style={{fontWeight:800,fontSize:17,color:T.text}}>{title}</div><button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button></div><div style={{overflowY:"auto",padding:"16px 20px",flex:1}}>{children}</div></div></div>;}
function PageHeader({title,T,onBack}){return<div style={{background:T.primary,color:"white",padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}><button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700}} onClick={onBack}>← Back</button><div style={{fontWeight:800,fontSize:17}}>{title}</div></div>;}
function Card({T,title,children}){return<div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:16,marginTop:12}}><div style={{fontSize:11,fontWeight:800,color:T.textHint,marginBottom:8,textTransform:"uppercase",letterSpacing:0.5}}>{title}</div>{children}</div>;}
function Toggle({value,onChange,accent}){return<div onClick={()=>onChange(!value)} style={{width:44,height:24,borderRadius:12,background:value?accent:"#cbd5e1",cursor:"pointer",position:"relative",transition:"background 0.2s",flexShrink:0}}><div style={{position:"absolute",top:2,left:value?22:2,width:20,height:20,borderRadius:"50%",background:"white",transition:"left 0.2s",boxShadow:"0 1px 3px rgba(0,0,0,0.2)"}}/></div>;}
function DaySel({todayDay,cycleLength,dayLabel,onChange,T}){return<div style={{display:"flex",alignItems:"center",gap:4,background:T.surface2,borderRadius:8,padding:"4px 8px",border:`1px solid ${T.border}`}}><button style={{background:"none",border:"none",color:T.textSub,fontSize:16,cursor:"pointer",padding:"0 2px"}} onClick={()=>onChange(Math.max(1,todayDay-1))}>‹</button><span style={{fontWeight:700,fontSize:12,minWidth:52,textAlign:"center",color:T.text}}>{dayLabel(todayDay-1)}</span><button style={{background:"none",border:"none",color:T.textSub,fontSize:16,cursor:"pointer",padding:"0 2px"}} onClick={()=>onChange(Math.min(cycleLength,todayDay+1))}>›</button></div>;}
const Inp=T=>({width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text,marginTop:4});
const Btn=bg=>({padding:"13px",background:bg,color:"white",border:"none",borderRadius:12,fontSize:15,fontWeight:800,cursor:"pointer",display:"block",textAlign:"center"});
const OutBtn=T=>({padding:"9px 14px",background:"transparent",color:T.text,border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:13,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center"});
const Lbl=({T,children})=><div style={{fontSize:12,fontWeight:700,color:T.textSub,marginBottom:2,marginTop:12,textTransform:"uppercase",letterSpacing:0.5}}>{children}</div>;

// ── CALENDAR TAB ──────────────────────────────────────────────────────────────
function CalendarTab({structure,timetable,notes,setNotes,schoolData,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,onOpenLesson,openBreak,todayDay,setTodayDay,meetings,setMeetings,setMeetingModal,covers,setCovers,setCoverModal,settings,calendarView,setCalendarView}){
  const is5day=structure.cycleLength<=5;
  const view=calendarView;
  const setView=setCalendarView;
  const[monthOffset,setMonthOffset]=useState(0);
  const[weekOffset,setWeekOffset]=useState(0);

  const iconMeetings=(active)=>(
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9" cy="7" r="3.2" stroke="currentColor" strokeWidth="1.5" fill={active?"#dbeafe":"none"}/>
      <circle cx="17" cy="8" r="2.4" stroke="currentColor" strokeWidth="1.4" fill={active?"#dbeafe":"none"}/>
      <path d="M2 19c0-3.3 3.1-6 7-6s7 2.7 7 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
      <path d="M17 13c2.2 0.4 4 2 4 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
    </svg>
  );
  const iconCover=(active)=>(
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="3" width="13" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" fill={active?"#fff7ed":"none"}/>
      <line x1="6.5" y1="8" x2="12.5" y2="8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <line x1="6.5" y1="11" x2="12.5" y2="11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <line x1="6.5" y1="14" x2="10" y2="14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <circle cx="18" cy="17" r="4.5" stroke={active?"#f97316":"currentColor"} strokeWidth="1.4" fill={active?"#fff7ed":"none"}/>
      <line x1="18" y1="14.5" x2="18" y2="17" stroke={active?"#f97316":"currentColor"} strokeWidth="1.4" strokeLinecap="round"/>
      <line x1="18" y1="17" x2="19.5" y2="18.5" stroke={active?"#f97316":"currentColor"} strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );

  // Build tab list — hide Cycle for 5-day schools
  const tabs=[
    {id:"week",label:"Week",icon:(active)=>(
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2.5" y="4" width="19" height="17.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" fill={active?"#f0fdf4":"none"}/>
        <line x1="2.5" y1="10" x2="21.5" y2="10" stroke="currentColor" strokeWidth="1.4"/>
        <line x1="7.5" y1="2.5" x2="7.5" y2="6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        <line x1="16.5" y1="2.5" x2="16.5" y2="6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        <line x1="2.5" y1="16" x2="21.5" y2="16" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2"/>
        <rect x="5" y="12" width="14" height="3" rx="1" fill={active?"#16a34a":"currentColor"} opacity={active?0.25:0.1}/>
      </svg>
    )},
    {id:"month",label:"Month",icon:(active)=>(
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2.5" y="4" width="19" height="17.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" fill={active?"#fff8f0":"none"}/>
        <line x1="2.5" y1="10" x2="21.5" y2="10" stroke="currentColor" strokeWidth="1.4"/>
        <line x1="7.5" y1="2.5" x2="7.5" y2="6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        <line x1="16.5" y1="2.5" x2="16.5" y2="6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
        <rect x="6" y="13" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
        <rect x="10.5" y="13" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
        <rect x="15" y="13" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
        <rect x="6" y="17" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
        <rect x="10.5" y="17" width="3" height="2.5" rx="0.6" fill={active?"#f97316":"currentColor"} opacity={active?1:0.5}/>
      </svg>
    )},
    ...(!is5day?[{id:"cycle",label:"Cycle",icon:(active)=>(
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.5" fill={active?"#e8f0fe":"none"}/>
        <line x1="2.5" y1="8" x2="21.5" y2="8" stroke="currentColor" strokeWidth="1.4"/>
        <line x1="9" y1="8" x2="9" y2="21.5" stroke="currentColor" strokeWidth="1.4"/>
        <line x1="16" y1="8" x2="16" y2="21.5" stroke="currentColor" strokeWidth="1.4"/>
        <line x1="2.5" y1="14" x2="21.5" y2="14" stroke="currentColor" strokeWidth="1.4"/>
        <rect x="4" y="4" width="4" height="3" rx="0.8" fill={active?"#4F86C6":"currentColor"} opacity={active?1:0.5}/>
        <rect x="10" y="4" width="4" height="3" rx="0.8" fill={active?"#4F86C6":"currentColor"} opacity={active?1:0.5}/>
        <rect x="17" y="4" width="4" height="3" rx="0.8" fill={active?"#4F86C6":"currentColor"} opacity={active?1:0.5}/>
      </svg>
    )}]:[]),
    {id:"meetings",label:"Meetings",icon:iconMeetings},
    {id:"cover",label:"Cover",icon:iconCover},
  ];

  return<div style={{paddingBottom:16}}>
    <div style={{display:"flex",gap:0,margin:"12px 12px 0",background:T.surface2,borderRadius:10,padding:3}}>
      {tabs.map(v=>(
        <button key={v.id} style={{flex:1,padding:"7px 4px",borderRadius:8,border:"none",background:view===v.id?T.surface:"transparent",color:view===v.id?T.text:T.textSub,fontWeight:700,cursor:"pointer",fontSize:11,boxShadow:view===v.id?"0 1px 3px rgba(0,0,0,0.08)":"none",transition:"all 0.15s",display:"flex",flexDirection:"column",alignItems:"center",gap:3}} onClick={()=>setView(v.id)}>
          {v.icon(view===v.id)}
          {v.label}
        </button>
      ))}
    </div>

    {view==="week"&&<WeekView structure={structure} timetable={timetable} notes={notes} schoolData={schoolData} T={T} fs={fs} dayLabel={dayLabel} getClassColor={getClassColor} getSubjectColor={getSubjectColor} getRoomColor={getRoomColor} onOpenLesson={onOpenLesson} openBreak={openBreak} meetings={meetings} setMeetingModal={setMeetingModal} covers={covers} setCoverModal={setCoverModal} settings={settings} weekOffset={weekOffset} setWeekOffset={setWeekOffset}/>}
    {view==="month"&&<MonthView structure={structure} timetable={timetable} notes={notes} setNotes={setNotes} schoolData={schoolData} T={T} fs={fs} dayLabel={dayLabel} getLessonColor={getLessonColor} getClassColor={getClassColor} getSubjectColor={getSubjectColor} getRoomColor={getRoomColor} onOpenLesson={onOpenLesson} openBreak={openBreak} monthOffset={monthOffset} setMonthOffset={setMonthOffset} todayDay={todayDay} setTodayDay={setTodayDay} meetings={meetings} setMeetingModal={setMeetingModal} covers={covers} setCoverModal={setCoverModal}/>}
    {view==="cycle"&&<CycleView structure={structure} timetable={timetable} notes={notes} T={T} fs={fs} dayLabel={dayLabel} getLessonColor={getLessonColor} getClassColor={getClassColor} getSubjectColor={getSubjectColor} getRoomColor={getRoomColor} onOpenLesson={onOpenLesson}/>}
    {view==="meetings"&&<MeetingsListView meetings={meetings} setMeetingModal={setMeetingModal} T={T} fs={fs}/>}
    {view==="cover"&&<CoverListView covers={covers} setCoverModal={setCoverModal} T={T} fs={fs}/>}
  </div>;
}

// ── MONTH VIEW ────────────────────────────────────────────────────────────────
function MonthView({structure,timetable,notes,setNotes,schoolData,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,onOpenLesson,openBreak,monthOffset,setMonthOffset,todayDay,setTodayDay,meetings,setMeetingModal,covers,setCoverModal}){
  const[selectedDate,setSelectedDate]=useState(todayISO());
  const[dayPanel,setDayPanel]=useState(null); // ISO date string

  const today=todayISO();
  const baseDate=new Date();
  baseDate.setDate(1);
  baseDate.setMonth(baseDate.getMonth()+monthOffset);
  const year=baseDate.getFullYear();
  const month=baseDate.getMonth();
  const monthName=baseDate.toLocaleDateString("en-IE",{month:"long",year:"numeric"});

  // Build calendar grid — Mon to Sun
  const firstDay=new Date(year,month,1,12,0,0);
  const lastDay=new Date(year,month+1,0,12,0,0);
  // Start from Monday of the week containing the 1st
  const startDow=firstDay.getDay(); // 0=Sun
  const startOffset=startDow===0?6:startDow-1; // days before 1st (Mon-based)
  const gridStart=new Date(year,month,1-startOffset,12,0,0);

  const weeks=[];
  let cur=new Date(gridStart);
  while(cur<=lastDay||weeks.length<6){
    const week=[];
    for(let d=0;d<7;d++){
      week.push(new Date(cur));
      cur.setDate(cur.getDate()+1);
    }
    weeks.push(week);
    if(cur>lastDay&&weeks.length>=4)break;
  }

  // Build a map: ISO date -> {cycleDay, lessons, hasPlanned, hasUnplanned, hasHW, isHoliday}
  const dateMap={};
  if(schoolData?.termStart&&schoolData?.termEnd){
    const termStart=parseLocalDate(schoolData.termStart);
    const termEnd=parseLocalDate(schoolData.termEnd);
    const holidayRanges=(schoolData.holidays||[]).map(h=>({s:parseLocalDate(h.start),e:parseLocalDate(h.end||h.start)}));
    const isHoliday=d=>{const dl=localISO(d);return holidayRanges.some(r=>dl>=localISO(r.s)&&dl<=localISO(r.e));};
    // Day 1=Mon, Day 2=Tue, Day 3=Wed, Day 4=Thu, Day 5=Fri (weekday-locked)
    // JS getDay(): 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
    // For cycles > 5 (e.g. 10-day Week A/B), we need a week counter too
    const dowToCycleDay=(dow, weekNum)=>{
      const dayInWeek=dow-1; // Mon=0, Tue=1 ... Fri=4
      if(structure.cycleLength<=5) return dayInWeek+1;
      // 10-day cycle: Week A = days 1-5, Week B = days 6-10
      return (weekNum%2)*5 + dayInWeek + 1;
    };
    let cursor=new Date(termStart), weekNum=0;
    let lastMonday=null;
    while(localISO(cursor)<=localISO(termEnd)){
      const dow=cursor.getDay();
      // Track week number by counting Mondays
      if(dow===1){
        if(lastMonday===null) weekNum=0;
        else weekNum++;
        lastMonday=localISO(cursor);
      }
      if(dow!==0&&dow!==6){
        const iso=localISO(cursor);
        if(isHoliday(cursor)){
          dateMap[iso]={isHoliday:true,cycleDay:null,lessons:[]};
        } else {
          const cd=dowToCycleDay(dow, weekNum);
          const lessonPeriods=structure.periods.filter(p=>p.type==="lesson");
          const lessons=lessonPeriods.map(p=>{
            const key=`d${cd}_${p.id}`;
            return{key,period:p,lesson:timetable[key]||null};
          }).filter(l=>l.lesson);
          const hasPlanned=lessons.some(l=>planStatus(notes[l.key])==="green");
          const hasAmber=lessons.some(l=>planStatus(notes[l.key])==="amber");
          const hasUnplanned=lessons.some(l=>planStatus(notes[l.key])==="red");
          const hasHW=lessons.some(l=>notes[l.key]?.homework);
          dateMap[iso]={isHoliday:false,cycleDay:cd,lessons,hasPlanned,hasAmber,hasUnplanned,hasHW,isSchoolDay:true};
        }
      }
      cursor.setDate(cursor.getDate()+1);
    }
    // Also mark term weekends (Sat/Sun within term, not holidays)
    let wCursor=new Date(termStart);
    while(localISO(wCursor)<=localISO(termEnd)){
      const dow=wCursor.getDay();
      if(dow===0||dow===6){
        const iso=localISO(wCursor);
        if(!isHoliday(wCursor)){
          dateMap[iso]={isTermWeekend:true,isSchoolDay:false,lessons:[]};
        }
      }
      wCursor.setDate(wCursor.getDate()+1);
    }
  }

  const handleDayTap=(iso,info)=>{
    if(!info?.isSchoolDay&&!info?.isTermWeekend)return;
    setSelectedDate(iso);
    setDayPanel(iso);
    if(info.cycleDay) setTodayDay(info.cycleDay);
  };

  const DOW_LABELS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

  return<div>
    {/* Month header */}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 16px 8px"}}>
      <button style={{background:T.surface2,border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 12px",cursor:"pointer",color:T.text,fontWeight:700,fontSize:14}} onClick={()=>setMonthOffset(m=>m-1)}>‹</button>
      <div style={{textAlign:"center"}}>
        <div style={{fontWeight:800,fontSize:15*fs,color:T.text}}>{monthName}</div>
        {monthOffset!==0&&<button style={{background:"none",border:"none",fontSize:11,color:T.accent,cursor:"pointer",fontWeight:700,marginTop:2}} onClick={()=>setMonthOffset(0)}>Back to today</button>}
      </div>
      <button style={{background:T.surface2,border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 12px",cursor:"pointer",color:T.text,fontWeight:700,fontSize:14}} onClick={()=>setMonthOffset(m=>m+1)}>›</button>
    </div>

    {/* Legend */}
    <div style={{display:"flex",gap:12,padding:"0 16px 8px",flexWrap:"wrap"}}>
      {[{c:"#16a34a",l:"Complete"},{c:"#f59e0b",l:"In progress"},{c:"#ef4444",l:"Not planned"},{c:"#4F86C6",l:"Meeting"},{c:"#f97316",l:"Cover"},{c:"#f0fdf4",border:"#bbf7d0",l:"Term weekend"},{c:"#94a3b8",l:"Holiday"},{c:T.surface2,l:"Out of term"}].map(({c,l,border})=>(
        <div key={l} style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:8,height:8,borderRadius:"50%",background:c,border:border?`1px solid ${border}`:"none"}}/><span style={{fontSize:10,color:T.textSub}}>{l}</span></div>
      ))}
    </div>

    {/* Day of week headers */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",padding:"0 8px"}}>
      {DOW_LABELS.map(d=><div key={d} style={{textAlign:"center",fontSize:10,fontWeight:700,color:T.textHint,padding:"4px 0"}}>{d}</div>)}
    </div>

    {/* Calendar grid */}
    <div style={{padding:"0 8px"}}>
      {weeks.map((week,wi)=>(
        <div key={wi} style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:2}}>
          {week.map((date,di)=>{
            const iso=localISO(date);
            const inMonth=date.getMonth()===month;
            const isToday=iso===today;
            const isSelected=iso===selectedDate;
            const info=dateMap[iso];
            const isWeekend=di>=5;
            const isSchool=info?.isSchoolDay;
            const isHol=info?.isHoliday;

            // Dot indicators
            const dots=[];
            if(isSchool){
              if(info.hasPlanned)dots.push("#16a34a");
              if(info.hasAmber)dots.push("#f59e0b");
              if(info.hasUnplanned)dots.push("#ef4444");
              if(info.hasHW)dots.push("#f59e0b");
            }

            // Classify day for styling
            const isTermWeekend=info?.isTermWeekend;
            const hasMeeting=meetings&&(meetings[iso]||[]).length>0;
            const hasCover=covers&&(covers[iso]||[]).length>0;
            const isInTerm=isSchool||isHol||isTermWeekend;
            const isOutOfTerm=inMonth&&!isInTerm&&schoolData?.termStart; // in month but outside term
            const weekendNote=isTermWeekend?notes[`weekend_${iso}`]||null:null;
            const isClickable=isSchool||isTermWeekend;

            // Background colour
            let cellBg=T.surface;
            if(isSelected&&isClickable)cellBg=`${T.accent}20`;
            else if(isToday)cellBg=`${T.accent}10`;
            else if(isHol)cellBg="#fef3c7";
            else if(isTermWeekend)cellBg="#f0fdf4"; // pale green for term weekends
            else if(isOutOfTerm)cellBg=T.surface2;  // greyed for out-of-term

            return<div key={iso} onClick={()=>handleDayTap(iso,info)} style={{
              borderRadius:8,padding:"4px 2px",minHeight:44,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-start",
              cursor:isClickable?"pointer":"default",
              background:cellBg,
              border:isToday?`1.5px solid ${T.accent}`:isSelected&&isClickable?`1.5px solid ${T.accent}`:isTermWeekend?`1px solid #bbf7d0`:`1px solid ${T.border}`,
              opacity:inMonth?(isOutOfTerm?0.45:1):0.25,
            }}>
              <div style={{fontSize:12,fontWeight:isToday?800:400,color:isToday?T.accent:isOutOfTerm?T.textHint:isWeekend?isTermWeekend?"#16a34a":T.textHint:isHol?T.textHint:T.text,marginBottom:2}}>{date.getDate()}</div>
              {isSchool&&info.cycleDay&&<div style={{fontSize:8,color:T.textHint,fontWeight:600,marginBottom:2}}>{"D"+info.cycleDay}</div>}
              {isHol&&<div style={{fontSize:8,color:"#d97706",fontWeight:700}}>Holiday</div>}
              {isTermWeekend&&weekendNote&&<div style={{fontSize:7,color:"#16a34a",fontWeight:700,textAlign:"center",lineHeight:1.2,maxWidth:36,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{weekendNote.note||"📌"}</div>}
              <div style={{display:"flex",gap:2,marginTop:"auto",paddingBottom:2,flexWrap:"wrap",justifyContent:"center"}}>
                {dots.map((c,i)=><div key={i} style={{width:5,height:5,borderRadius:"50%",background:c}}/>)}
                {hasMeeting&&<div style={{width:5,height:5,borderRadius:"50%",background:"#4F86C6"}}/>}
                {hasCover&&<div style={{width:5,height:5,borderRadius:"50%",background:"#f97316"}}/>}
              </div>
            </div>;
          })}
        </div>
      ))}
    </div>

    {/* Day panel — slide up when a school day is tapped */}
    {dayPanel&&(dateMap[dayPanel]?.isSchoolDay||dateMap[dayPanel]?.isTermWeekend)&&(
      <DayPanel
        iso={dayPanel}
        info={dateMap[dayPanel]}
        notes={notes}
        setNotes={setNotes}
        meetings={meetings}
        setMeetingModal={setMeetingModal}
        covers={covers}
        setCoverModal={setCoverModal}
        structure={structure}
        T={T} fs={fs}
        dayLabel={dayLabel}
        getLessonColor={getLessonColor}
        getClassColor={getClassColor}
        getSubjectColor={getSubjectColor}
        getRoomColor={getRoomColor}
        onOpenLesson={onOpenLesson}
        openBreak={openBreak}
        onClose={()=>setDayPanel(null)}
      />
    )}
  </div>;
}

// ── DAY PANEL ─────────────────────────────────────────────────────────────────
function DayPanel({iso,info,notes,setNotes,meetings,setMeetingModal,covers,setCoverModal,structure,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,onOpenLesson,openBreak,onClose}){
  const displayDate=formatDate(iso);
  const today=todayISO();
  const isToday=iso===today;
  const cd=info.cycleDay;

  // Weekend note handling
  const weekendKey=`weekend_${iso}`;
  const[weekendNote,setWeekendNote]=useState((notes[weekendKey]||{}).note||"");
  const[weekendDirty,setWeekendDirty]=useState(false);
  const[weekendSaved,setWeekendSaved]=useState(false);
  const saveWeekendNote=()=>{
    setNotes(p=>({...p,[weekendKey]:{note:weekendNote}}));
    setWeekendSaved(true);setWeekendDirty(false);
    setTimeout(()=>setWeekendSaved(false),1500);
  };

  // Term weekend — show simple note panel instead of schedule
  if(info?.isTermWeekend){
    const dowName=parseLocalDate(iso).toLocaleDateString("en-IE",{weekday:"long"});
    return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:600}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,boxShadow:"0 -4px 24px rgba(0,0,0,0.15)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid #bbf7d0`,background:"#f0fdf4",borderRadius:"20px 20px 0 0"}}>
          <div>
            <div style={{fontWeight:800,fontSize:16*fs,color:T.text}}>{displayDate}{isToday&&<span style={{marginLeft:8,fontSize:11,fontWeight:800,color:"#16a34a",background:"#dcfce7",padding:"2px 7px",borderRadius:10}}>Today</span>}</div>
            <div style={{fontSize:12,color:"#16a34a",marginTop:2}}>{dowName} · Term weekend</div>
          </div>
          <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
        </div>
        <div style={{padding:"16px 20px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>School Event / Note</div>
          <textarea
            style={{width:"100%",padding:"10px 12px",border:`1.5px solid ${T.border}`,borderRadius:10,fontSize:14,fontFamily:"inherit",boxSizing:"border-box",outline:"none",background:T.surface,color:T.text,resize:"vertical",minHeight:80}}
            value={weekendNote}
            onChange={e=>{setWeekendNote(e.target.value);setWeekendDirty(true);setWeekendSaved(false);}}
            placeholder="Add a note for this weekend (e.g. Open Day, Sports Day, Staff planning day)..."
          />
          <div style={{display:"flex",gap:8,marginTop:10}}>
            {(notes[weekendKey]?.note)&&<button style={{flex:1,padding:"10px",background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:10,fontWeight:700,cursor:"pointer",fontSize:13}} onClick={()=>{setNotes(p=>{const n={...p};delete n[weekendKey];return n;});setWeekendNote("");setWeekendDirty(false);onClose();}}>Clear</button>}
            <button style={{flex:2,padding:"11px",background:weekendSaved?"#16a34a":weekendDirty?"#1e3a5f":"#94a3b8",color:"white",border:"none",borderRadius:10,fontWeight:800,cursor:weekendDirty?"pointer":"default",fontSize:14,transition:"background 0.2s"}} onClick={weekendDirty?saveWeekendNote:undefined}>
              {weekendSaved?"✓ Saved!":weekendDirty?"Save Note":"No changes"}
            </button>
          </div>
        </div>
      </div>
    </div>;
  }

  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:600}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"80vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.15)"}}>
      {/* Panel header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`}}>
        <div>
          <div style={{fontWeight:800,fontSize:16*fs,color:T.text}}>{displayDate}{isToday&&<span style={{marginLeft:8,fontSize:11,fontWeight:800,color:"#16a34a",background:"#dcfce7",padding:"2px 7px",borderRadius:10}}>Today</span>}</div>
          <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4,flexWrap:"wrap"}}>
            <span style={{fontSize:12,color:T.textSub}}>{parseLocalDate(iso).toLocaleDateString("en-IE",{weekday:"long"})}</span>
            <span style={{fontSize:11,color:T.textHint}}>·</span>
            <span style={{fontSize:11,fontWeight:700,color:T.textHint,background:T.surface2,padding:"1px 7px",borderRadius:10,border:`1px solid ${T.border}`}}>{info.lessons.length} lesson{info.lessons.length!==1?"s":""}</span>
            <span style={{fontSize:11,color:T.textHint}}>· Day {cd}</span>
          </div>
        </div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
      </div>

      {/* Full schedule — all periods in order */}
      <div style={{overflowY:"auto",flex:1,padding:"4px 0 16px"}}>
        {structure.periods.map(p=>{
          // Break / lunch row
          if(p.type==="break"){
            const isLunch=p.label.toLowerCase().includes("lunch");
            const bKey=breakNoteKey(cd,p);
            const bNote=notes[bKey]||null;
            const bType=bNote?.type?breakTypeInfo(bNote.type):null;
            const bColor=bType?bType.color:isLunch?"#4F86C6":"#94a3b8";
            return<div key={p.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 16px",background:isLunch?"#f0f4ff":T.surface2,borderLeft:`3px solid ${bColor}`,borderBottom:`1px solid ${T.border}`,minHeight:32,cursor:"pointer"}} onClick={()=>{onClose();openBreak(bKey,p,cd);}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:12}}>{isLunch?"🍽":"☕"}</span>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:bType?bType.color:T.textHint}}>{p.label} <span style={{color:T.textHint,fontWeight:400}}>{p.start}–{p.end}</span></div>
                  {bNote?.note&&<div style={{fontSize:11,color:T.textSub,fontStyle:"italic"}}>{bType&&<span style={{color:bType.color,fontWeight:700}}>{bType.icon} {bType.label} · </span>}{bNote.note}</div>}
                  {!bNote&&<div style={{fontSize:10,color:T.textHint}}>Tap to add note</div>}
                </div>
              </div>
            </div>;
          }
          // Lesson row
          const key=`d${cd}_${p.id}`;
          const lesson=info.lessons.find(l=>l.key===key)?.lesson||null;
          const note=notes[key]||{};
          const cc=getClassColor(lesson),sc=getSubjectColor(lesson),rc=getRoomColor(lesson);
          const labelColor=lesson?.className?darkenHex(cc,50):T.textHint;
          const planned=!!note.objective;
          const hasHW=!!note.homework;
          return<div key={p.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:`4px solid ${lesson?cc:T.border}`,background:lesson?`${cc}06`:"transparent"}} onClick={()=>{if(lesson){onClose();onOpenLesson(key,p,lesson);}}}>
            <div style={{flex:1}}>
              <div style={{fontSize:11,color:T.textHint,fontWeight:700,textTransform:"uppercase",letterSpacing:0.3}}>{p.label} <span style={{fontWeight:400}}>{p.start}–{p.end}</span></div>
              <div style={{fontSize:18*fs,fontWeight:800,color:labelColor,marginTop:1,lineHeight:1.2}}>{lesson?.className||<span style={{color:T.textHint,fontWeight:400,fontSize:13}}>No class</span>}</div>
              {lesson?.subject&&<div style={{fontSize:13,color:sc,fontWeight:600,marginTop:1}}>{lesson.subject}</div>}
              {lesson?.room&&<div style={{fontSize:12,color:rc,fontWeight:600,marginTop:2}}>📍 {lesson.room}</div>}
              {note.objective&&<div style={{fontSize:11,color:T.textSub,marginTop:3,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:220}}>🎯 {note.objective}</div>}
            </div>
            {lesson&&<div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,minWidth:60}}>
              <TrafficDot status={planStatus(note)} size={10}/>
              {hasHW&&<div style={{fontSize:10,fontWeight:800,padding:"2px 6px",borderRadius:6,background:"#fef3c7",color:"#d97706"}}>📝 HW</div>}
            </div>}
          </div>;
        })}
      </div>

      {/* Meetings for this day */}
      {(()=>{
        const dayMeetings=getMeetingsForDate(meetings||{},iso);
        return<>
          {dayMeetings.length>0&&<div style={{borderTop:`1px solid ${T.border}`,paddingTop:8,marginTop:4}}>
            <div style={{padding:"6px 20px 4px",fontSize:11,fontWeight:800,color:"#4F86C6",letterSpacing:0.5,textTransform:"uppercase"}}>Meetings</div>
            {dayMeetings.map(m=>(
              <div key={m.id} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"10px 20px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:"3px solid #4F86C6",background:"#f0f7ff"}} onClick={()=>{onClose();setMeetingModal({date:iso,meeting:m});}}>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14,color:T.text}}>👥 {m.title}</div>
                  {m.location&&<div style={{fontSize:12,color:"#4F86C6",marginTop:2}}>📍 {m.location}</div>}
                  {m.notes&&<div style={{fontSize:11,color:T.textSub,marginTop:2,fontStyle:"italic"}}>{m.notes}</div>}
                </div>
                <div style={{fontSize:12,fontWeight:700,color:"#4F86C6",textAlign:"right",flexShrink:0,marginLeft:8}}>
                  <div>{m.startTime}</div>
                  <div style={{color:T.textHint}}>–{m.endTime}</div>
                </div>
              </div>
            ))}
          </div>}
          {/* Covers for this day */}
          {(()=>{
            const dayCovers=getCoversForDate(covers||{},iso);
            if(dayCovers.length===0)return null;
            return<div style={{borderTop:`1px solid ${T.border}`,paddingTop:8,marginTop:4}}>
              <div style={{padding:"6px 20px 4px",fontSize:11,fontWeight:800,color:"#f97316",letterSpacing:0.5,textTransform:"uppercase"}}>Cover Lessons</div>
              {dayCovers.map(c=>(
                <div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"10px 20px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:"3px solid #f97316",background:"#fff7ed"}} onClick={()=>{onClose();setCoverModal({date:iso,period:null,cover:c});}}>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:14,color:T.text}}>🔄 {c.className||"Cover"}{c.subject?` · ${c.subject}`:""}</div>
                    {c.room&&<div style={{fontSize:12,color:"#f97316",marginTop:2}}>📍 {c.room}</div>}
                    {c.notes&&<div style={{fontSize:11,color:T.textSub,marginTop:2,fontStyle:"italic"}}>{c.notes}</div>}
                  </div>
                  <div style={{fontSize:12,fontWeight:700,color:"#f97316",textAlign:"right",flexShrink:0,marginLeft:8}}>
                    <div>{c.startTime}</div>
                    <div style={{color:T.textHint}}>–{c.endTime}</div>
                  </div>
                </div>
              ))}
            </div>;
          })()}
          <div style={{padding:"10px 20px"}}>
            <button style={{width:"100%",padding:"9px",background:"#eff6ff",border:"1.5px dashed #93c5fd",borderRadius:10,cursor:"pointer",color:"#4F86C6",fontWeight:700,fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",gap:6}} onClick={()=>{onClose();setMeetingModal({date:iso,meeting:null});}}>
              👥 Add Meeting for this day
            </button>
          </div>
        </>;
      })()}
    </div>
  </div>;
}

// ── CYCLE VIEW ────────────────────────────────────────────────────────────────
function CycleView({structure,timetable,notes,T,fs,dayLabel,getLessonColor,getClassColor,getSubjectColor,getRoomColor,onOpenLesson}){
  const lessonPeriods=structure.periods.filter(p=>p.type==="lesson");
  const days=Array.from({length:structure.cycleLength},(_,i)=>i+1);
  const today=todayISO();

  // Planning status per slot
  const getStatus=(key)=>{
    const lesson=timetable[key];
    if(!lesson?.className)return"empty";
    const note=notes[key]||{};
    return planStatus(note); // "red"|"amber"|"green"
  };

  const statusStyle=(status,color)=>{
    if(status==="green")return{background:`${color}20`,borderTop:`3px solid ${color}`};
    if(status==="amber")return{background:"#fefce8",borderTop:"3px solid #f59e0b"};
    if(status==="red")return{background:"#fef2f2",borderTop:"3px solid #ef4444"};
    return{background:T.surface,borderTop:`1px solid ${T.border}`};
  };

  // Summary stats
  const allSlots=lessonPeriods.flatMap(p=>days.map(d=>({key:`d${d}_${p.id}`,lesson:timetable[`d${d}_${p.id}`]})));
  const filled=allSlots.filter(s=>s.lesson?.className);
  const planned=filled.filter(s=>notes[s.key]?.objective);

  return<div style={{paddingBottom:24}}>
    {/* Stats bar */}
    <div style={{display:"flex",gap:0,margin:"12px 12px 0",background:T.surface2,borderRadius:10,overflow:"hidden",border:`1px solid ${T.border}`}}>
      {[
        {v:filled.length,l:"lessons",c:T.text},
        {v:planned.length,l:"planned",c:"#16a34a"},
        {v:filled.length-planned.length,l:"to plan",c:filled.length-planned.length>0?"#f97316":T.textHint},
        {v:`${Math.round((planned.length/Math.max(filled.length,1))*100)}%`,l:"coverage",c:T.accent},
      ].map((s,i)=>(
        <div key={i} style={{flex:1,padding:"10px 4px",textAlign:"center",borderRight:i<3?`1px solid ${T.border}`:"none"}}>
          <div style={{fontSize:18,fontWeight:800,color:s.c}}>{s.v}</div>
          <div style={{fontSize:9,color:T.textHint,textTransform:"uppercase",letterSpacing:0.3}}>{s.l}</div>
        </div>
      ))}
    </div>

    {/* Legend */}
    <div style={{display:"flex",gap:12,padding:"8px 16px",flexWrap:"wrap"}}>
      {[{c:"#16a34a",l:"Complete"},{c:"#f59e0b",l:"In progress"},{c:"#ef4444",l:"Not planned"},{c:T.border,l:"Empty slot"}].map(({c,l})=>(
        <div key={l} style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:8,height:8,borderRadius:2,background:c}}/><span style={{fontSize:10,color:T.textSub}}>{l}</span></div>
      ))}
    </div>

    {/* Cycle grid */}
    <div style={{overflowX:"auto",padding:"0 8px"}}>
      <table style={{borderCollapse:"collapse",tableLayout:"fixed",width:"100%",fontSize:11}}>
        <colgroup>
          <col style={{width:50}}/>
          {days.map(d=><col key={d} style={{width:`${Math.floor((100-13)/structure.cycleLength)}%`}}/>)}
        </colgroup>
        <thead>
          <tr>
            <th style={{padding:"6px 4px",background:T.surface2,fontSize:10,fontWeight:700,color:T.textSub,textAlign:"left",borderBottom:`2px solid ${T.border}`}}></th>
            {days.map(d=>(
              <th key={d} style={{padding:"6px 3px",background:T.surface2,fontSize:10,fontWeight:700,color:T.textSub,textAlign:"center",borderBottom:`2px solid ${T.border}`,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                {dayLabel(d-1)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lessonPeriods.map((p,pi)=>{
            return<tr key={p.id}>
              <td style={{padding:"5px 4px",background:T.surface2,borderBottom:`1px solid ${T.border}`,fontSize:10}}>
                <div style={{fontWeight:700,color:T.textSub,whiteSpace:"nowrap",overflow:"hidden"}}>{p.label.replace("Period ","P")}</div>
                <div style={{color:T.textHint,fontSize:9,marginTop:1}}>{p.start}</div>
              </td>
              {days.map(d=>{
                const key=`d${d}_${p.id}`;
                const lesson=timetable[key];
                const cc=getClassColor(lesson),sc=getSubjectColor(lesson);
                const labelColor=lesson?.className?darkenHex(cc,50):T.textHint;
                const status=getStatus(key);
                const ss=statusStyle(status,cc);
                const hasHW=!!notes[key]?.homework;

                return<td key={d} style={{padding:"4px 3px",borderBottom:`1px solid ${T.border}`,...ss,textAlign:"center",cursor:lesson?"pointer":"default",overflow:"hidden",position:"relative"}} onClick={()=>lesson&&onOpenLesson(key,p,lesson)}>
                  {lesson?(<>
                    <div style={{fontWeight:800,color:labelColor,fontSize:11,lineHeight:1.2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.className}</div>
                    {lesson.subject&&<div style={{fontSize:8,color:sc,fontWeight:600,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lesson.subject}</div>}
                    <div style={{display:"flex",justifyContent:"center",marginTop:2}}><TrafficDot status={status==="planned"?"green":status==="unplanned"?"red":"amber"} size={7}/></div>
                    {hasHW&&<div style={{position:"absolute",top:2,right:2,width:5,height:5,borderRadius:"50%",background:"#f59e0b"}}/>}
                  </>):<div style={{color:T.textHint,fontSize:12,fontWeight:300}}>·</div>}
                </td>;
              })}
            </tr>;
          })}
        </tbody>
      </table>
    </div>

    {/* Cycle key */}
    <div style={{margin:"12px 12px 0",padding:"10px 14px",background:T.surface2,borderRadius:10,border:`1px solid ${T.border}`}}>
      <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>Cycle</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        {days.map(d=>{
          const count=lessonPeriods.filter(p=>timetable[`d${d}_${p.id}`]?.className).length;
          const plannedCount=lessonPeriods.filter(p=>notes[`d${d}_${p.id}`]?.objective&&timetable[`d${d}_${p.id}`]?.className).length;
          return<div key={d} style={{background:T.surface,borderRadius:8,padding:"5px 10px",border:`1px solid ${T.border}`,textAlign:"center",minWidth:52}}>
            <div style={{fontSize:11,fontWeight:700,color:T.text}}>{dayLabel(d-1)}</div>
            <div style={{fontSize:9,color:plannedCount===count&&count>0?"#16a34a":count>0?"#f97316":T.textHint,marginTop:1}}>{plannedCount}/{count}</div>
          </div>;
        })}
      </div>
    </div>
  </div>;
}

// ── TEMPLATE BANK ─────────────────────────────────────────────────────────────
function TemplateBank({T,fs,customTemplates,setCustomTemplates,push,pop}){
  const allTemplates=getAllTemplates(customTemplates);
  const importRef=React.useRef();

  const deleteCustom=(id)=>{
    if(window.confirm("Delete this template?"))
      setCustomTemplates(p=>p.filter(t=>t.id!==id));
  };

  const exportTemplate=(tpl)=>{
    const blob=new Blob([JSON.stringify(tpl,null,2)],{type:"application/json"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=`${tpl.name.replace(/\s+/g,"_")}_template.json`;
    a.click();
  };

  const importTemplate=(e)=>{
    const file=e.target.files[0];if(!file)return;
    const r=new FileReader();
    r.onload=ev=>{
      try{
        const t=JSON.parse(ev.target.result);
        if(!t.name||!Array.isArray(t.fields)){alert("Invalid template file.");return;}
        const newT={...t,id:`custom_${Date.now()}`,builtIn:false};
        setCustomTemplates(p=>[...p,newT]);
      }catch{alert("Could not read file.");}
    };
    r.readAsText(file);
  };

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <PageHeader title="Planning Templates" T={T} onBack={pop}/>
    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 24px"}}>

      {/* Actions */}
      <div style={{display:"flex",gap:8,marginBottom:16}}>
        <button style={{...Btn("#1e3a5f"),flex:2,padding:"11px"}} onClick={()=>push({name:"templateEditor",template:null})}>+ Create Template</button>
        <label style={{...OutBtn(T),flex:1,justifyContent:"center",cursor:"pointer",padding:"11px 10px"}}>
          ⬆ Import<input ref={importRef} type="file" accept=".json" style={{display:"none"}} onChange={importTemplate}/>
        </label>
      </div>

      {/* Built-in templates */}
      <div style={{fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",marginBottom:8}}>Built-in Templates</div>
      {BUILT_IN_TEMPLATES.map(tpl=>(
        <div key={tpl.id} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"12px 16px",marginBottom:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <span style={{fontSize:24}}>{tpl.icon}</span>
            <div>
              <div style={{fontWeight:700,fontSize:14,color:T.text}}>{tpl.name}</div>
              <div style={{fontSize:12,color:T.textHint,marginTop:2}}>{tpl.fields.length} fields · read-only</div>
            </div>
          </div>
          <div style={{display:"flex",gap:6}}>
            <button style={{...OutBtn(T),fontSize:12,padding:"6px 10px"}} onClick={()=>exportTemplate(tpl)}>📤</button>
            <button style={{...OutBtn(T),fontSize:12,padding:"6px 10px"}} onClick={()=>push({name:"templateEditor",template:{...tpl,id:`custom_${Date.now()}`,name:`${tpl.name} (copy)`,builtIn:false}})}>Copy & Edit</button>
          </div>
        </div>
      ))}

      {/* Custom templates */}
      {customTemplates.length>0&&<>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",marginBottom:8,marginTop:16}}>My Templates</div>
        {customTemplates.map(tpl=>(
          <div key={tpl.id} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"12px 16px",marginBottom:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <span style={{fontSize:24}}>{tpl.icon||"📋"}</span>
              <div>
                <div style={{fontWeight:700,fontSize:14,color:T.text}}>{tpl.name}</div>
                <div style={{fontSize:12,color:T.textHint,marginTop:2}}>{tpl.fields.length} fields · custom</div>
              </div>
            </div>
            <div style={{display:"flex",gap:6}}>
              <button style={{...OutBtn(T),fontSize:12,padding:"6px 10px"}} onClick={()=>exportTemplate(tpl)}>📤</button>
              <button style={{...OutBtn(T),fontSize:12,padding:"6px 10px"}} onClick={()=>push({name:"templateEditor",template:tpl})}>Edit</button>
              <button style={{...OutBtn(T),fontSize:12,padding:"6px 10px",color:"#dc2626",borderColor:"#fca5a5"}} onClick={()=>deleteCustom(tpl.id)}>Delete</button>
            </div>
          </div>
        ))}
      </>}
    </div>
  </div>;
}

// ── TEMPLATE EDITOR ───────────────────────────────────────────────────────────
const FIELD_ICONS=["🎯","📦","🚀","♿","💭","❓","🧠","🔍","💬","📖","✅","👥","💡","👁","✏️","🏁","⚡","📋","📚","🤝"];

function TemplateEditor({T,fs,template,onSave,pop}){
  const isNew=!template;
  const[form,setForm]=useState(template||{
    id:`custom_${Date.now()}`,
    name:"",
    icon:"📋",
    builtIn:false,
    fields:[
      {id:`f_${Date.now()}`,label:"Lesson Objective",icon:"🎯",placeholder:"What will students learn?"},
    ],
  });
  const[showIconPicker,setShowIconPicker]=useState(false);
  const[showFieldIconPicker,setShowFieldIconPicker]=useState(null);

  const addField=()=>{
    setForm(f=>({...f,fields:[...f.fields,{id:`f_${Date.now()}`,label:"",icon:"📝",placeholder:""}]}));
  };

  const updateField=(idx,key,val)=>{
    const fields=[...form.fields];
    fields[idx]={...fields[idx],[key]:val};
    setForm(f=>({...f,fields}));
  };

  const removeField=(idx)=>{
    setForm(f=>({...f,fields:f.fields.filter((_,i)=>i!==idx)}));
  };

  const moveField=(idx,dir)=>{
    const fields=[...form.fields];
    const swap=idx+dir;
    if(swap<0||swap>=fields.length)return;
    [fields[idx],fields[swap]]=[fields[swap],fields[idx]];
    setForm(f=>({...f,fields}));
  };

  const canSave=form.name.trim()&&form.fields.length>0;

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <PageHeader title={isNew?"New Template":"Edit Template"} T={T} onBack={pop}/>
    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 24px"}}>

      {/* Template name and icon */}
      <Card T={T} title="Template Details">
        <Lbl T={T}>Name</Lbl>
        <input style={Inp(T)} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Science Inquiry"/>
        <Lbl T={T}>Icon</Lbl>
        <div style={{display:"flex",alignItems:"center",gap:10,marginTop:4}}>
          <div style={{fontSize:32}}>{form.icon}</div>
          <button style={OutBtn(T)} onClick={()=>setShowIconPicker(p=>!p)}>Choose icon</button>
        </div>
        {showIconPicker&&<div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:8,padding:"10px",background:T.surface2,borderRadius:10}}>
          {FIELD_ICONS.map(ic=>(
            <button key={ic} style={{fontSize:22,background:form.icon===ic?`${T.accent}20`:"none",border:`1px solid ${form.icon===ic?T.accent:T.border}`,borderRadius:8,padding:"4px 8px",cursor:"pointer"}} onClick={()=>{setForm(f=>({...f,icon:ic}));setShowIconPicker(false);}}>{ic}</button>
          ))}
        </div>}
      </Card>

      {/* Fields */}
      <div style={{fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",margin:"16px 0 8px"}}>Fields</div>
      {form.fields.map((field,idx)=>(
        <div key={field.id} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,padding:"12px",marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
            <button style={{fontSize:20,background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"2px 6px",cursor:"pointer"}} onClick={()=>setShowFieldIconPicker(showFieldIconPicker===idx?null:idx)}>{field.icon||"📝"}</button>
            <input style={{...Inp(T),flex:1,marginTop:0}} value={field.label} onChange={e=>updateField(idx,"label",e.target.value)} placeholder="Field label"/>
            <button style={{background:"none",border:"none",cursor:"pointer",color:T.textHint,fontSize:16,padding:"0 4px"}} onClick={()=>moveField(idx,-1)} disabled={idx===0}>↑</button>
            <button style={{background:"none",border:"none",cursor:"pointer",color:T.textHint,fontSize:16,padding:"0 4px"}} onClick={()=>moveField(idx,1)} disabled={idx===form.fields.length-1}>↓</button>
            <button style={{background:"#fee2e2",border:"none",borderRadius:8,color:"#dc2626",padding:"4px 8px",cursor:"pointer",fontSize:13}} onClick={()=>removeField(idx)}>✕</button>
          </div>
          {showFieldIconPicker===idx&&<div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:8,padding:"8px",background:T.surface2,borderRadius:8}}>
            {FIELD_ICONS.map(ic=>(
              <button key={ic} style={{fontSize:18,background:field.icon===ic?`${T.accent}20`:"none",border:`1px solid ${field.icon===ic?T.accent:T.border}`,borderRadius:6,padding:"3px 6px",cursor:"pointer"}} onClick={()=>{updateField(idx,"icon",ic);setShowFieldIconPicker(null);}}>{ic}</button>
            ))}
          </div>}
          <input style={{...Inp(T),fontSize:12,marginTop:0}} value={field.placeholder||""} onChange={e=>updateField(idx,"placeholder",e.target.value)} placeholder="Placeholder hint text (optional)"/>
        </div>
      ))}
      <button style={{...OutBtn(T),width:"100%",justifyContent:"center",marginTop:4}} onClick={addField}>+ Add Field</button>
    </div>

    <div style={{position:"sticky",bottom:0,background:T.surface,borderTop:`1px solid ${T.border}`,padding:"12px 16px"}}>
      <button style={{...Btn(canSave?"#1e3a5f":"#94a3b8"),width:"100%",cursor:canSave?"pointer":"default"}} onClick={()=>{if(canSave)onSave(form);}}>
        {canSave?"Save Template":"Add a name and at least one field"}
      </button>
    </div>
  </div>;
}

// ── UNIT OVERVIEW PAGE ────────────────────────────────────────────────────────
function UnitOverviewPage({unit,classInfo,notes,structure,timetable,schoolData,T,fs,getClassColor,dayLabel,push,pop,units,setUnits}){
  const color=unit.color||getClassColor({className:classInfo.className});
  const labelColor=intensify(color);
  const unitSlots=classInfo.slots.filter(s=>unit.lessonKeys?.includes(s.key));

  // Expand each cycle slot to all actual dates within the unit date range, sorted chronologically
  const unitOccurrences=React.useMemo(()=>{
    if(!schoolData?.termStart)return[];
    const entries=[];
    unitSlots.forEach(({key,dayNum,period,lesson})=>{
      const allDates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]);
      allDates.forEach(date=>{
        // Filter to unit date range if set
        if(unit.dateStart&&date<unit.dateStart)return;
        if(unit.dateEnd&&date>unit.dateEnd)return;
        // Note key is date-specific
        const dateNoteKey=`${key}_${date}`;
        const note=notes[dateNoteKey]||notes[key]||{};
        entries.push({key,dateNoteKey,date,dayNum,period,lesson,note});
      });
    });
    // Sort chronologically, then by period start time within same date
    entries.sort((a,b)=>{
      if(a.date!==b.date)return a.date.localeCompare(b.date);
      return timeToMins(a.period.start)-timeToMins(b.period.start);
    });
    return entries;
  },[unitSlots,notes,schoolData,unit.dateStart,unit.dateEnd]);

  const green=unitOccurrences.filter(o=>planStatus(o.note)==="green").length;
  const total=unitOccurrences.length;
  const statusInfo=UNIT_STATUS.find(s=>s.id===unit.status)||UNIT_STATUS[0];
  const levelInfo=UNIT_LEVELS.find(l=>l.id===unit.level)||UNIT_LEVELS[0];

  const deleteUnit=()=>{
    if(window.confirm("Delete this unit? Lessons will become unassigned."))
      {setUnits(p=>p.filter(u=>u.id!==unit.id));pop();}
  };

  const printUnit=()=>{
    const lessonRows=unitOccurrences.map(({key,date,period,note})=>{
      return`<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:8px;font-size:13px">${formatDate(date)}</td><td style="padding:8px;font-size:13px">${period.label}</td><td style="padding:8px;font-size:13px">${note.objective||""}</td></tr>`;
    }).join("");
    const win=window.open("","_blank");
    win.document.write(`<!DOCTYPE html><html><head><title>Unit Overview</title><style>body{font-family:sans-serif;max-width:800px;margin:40px auto;padding:0 20px;color:#1e293b}h1{font-size:22px;margin:0}h2{font-size:14px;color:#64748b;margin:4px 0 16px}table{width:100%;border-collapse:collapse}th{text-align:left;padding:8px;background:#f8fafc;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#64748b}@media print{body{margin:20px}}</style></head><body>
      <div style="border-left:4px solid ${color};padding-left:16px;margin-bottom:24px">
        <h1>${unit.title}</h1><h2>${classInfo.className} · ${classInfo.subject} · ${levelInfo.label}</h2>
      </div>
      ${unit.outcomes?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">Learning Outcomes</div><div style="font-size:14px;white-space:pre-wrap;border:1px solid #e2e8f0;border-radius:8px;padding:12px">${unit.outcomes}</div></div>`:""}
      ${unit.keyVocab?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">Key Vocabulary</div><div style="font-size:14px;white-space:pre-wrap;border:1px solid #e2e8f0;border-radius:8px;padding:12px">${unit.keyVocab}</div></div>`:""}
      ${unit.assessmentDate?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">Assessment</div><div style="font-size:14px">${unit.assessmentType||"Assessment"} — ${formatDate(unit.assessmentDate)}</div></div>`:""}
      ${unit.resources?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">Resources</div><div style="font-size:14px;white-space:pre-wrap">${unit.resources}</div></div>`:""}
      ${unit.curriculumLinks?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">Curriculum Links</div><div style="font-size:14px;white-space:pre-wrap">${unit.curriculumLinks}</div></div>`:""}
      ${unit.differentiation?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:6px">Differentiation</div><div style="font-size:14px;white-space:pre-wrap">${unit.differentiation}</div></div>`:""}
      ${unitOccurrences.length>0?`<div style="margin-bottom:16px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:8px">Lessons (${unitOccurrences.length})</div><table><tr><th>Date</th><th>Period</th><th>Objective</th></tr>${lessonRows}</table></div>`:""}
      <script>window.print();</script></body></html>`);
    win.document.close();
  };

  const exportJSON=()=>{
    const data={unit,classInfo:{className:classInfo.className,subject:classInfo.subject},lessons:unitOccurrences.map(({date,period,note})=>({date,period:period.label,objective:note.objective||""}))};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download=`${classInfo.className}_${unit.title.replace(/\s+/g,"_")}.json`;a.click();
  };

  const Section=({label,value})=>value?<div style={{marginBottom:16}}>
    <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>{label}</div>
    <div style={{fontSize:14,color:T.text,background:T.surface2,borderRadius:10,padding:"10px 14px",whiteSpace:"pre-wrap",lineHeight:1.6}}>{value}</div>
  </div>:null;

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <div style={{background:T.primary,color:"white",padding:"14px 16px",display:"flex",alignItems:"flex-start",gap:12}}>
      <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700,flexShrink:0}} onClick={pop}>← Back</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:800,fontSize:18,lineHeight:1.2}}>{unit.title}</div>
        <div style={{fontSize:12,opacity:0.8,marginTop:2}}>{classInfo.className} · {classInfo.subject} · {levelInfo.icon} {levelInfo.label}</div>
      </div>
      <div style={{display:"flex",gap:6}}>
        <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 10px",cursor:"pointer",fontSize:13}} onClick={printUnit} title="Print / PDF">🖨️</button>
        <PremiumBtn style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 10px",cursor:"pointer",fontSize:13,position:"relative"}} onClick={()=>exportUnitPlans(unit,classInfo,unitOccurrences,getTemplate,customTemplates,notes)} title="Export unit plans">📤</PremiumBtn>
        <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 10px",cursor:"pointer",fontSize:13}} onClick={()=>push({name:"unitEditor",unit,classInfo})} title="Edit">✏️</button>
      </div>
    </div>

    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 24px"}}>
      {/* Status + progress */}
      <div style={{background:T.surface2,borderRadius:12,padding:"12px 16px",marginBottom:16,borderLeft:`4px solid ${color}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:12,color:T.textSub}}>{unit.dateStart?`${formatDate(unit.dateStart)}${unit.dateEnd?` → ${formatDate(unit.dateEnd)}`:""}`:""}</div>
          <div style={{display:"flex",alignItems:"center",gap:8,marginTop:6}}>
            <div style={{display:"flex",alignItems:"center",gap:3}}><TrafficDot status="green" size={8}/><span style={{fontSize:11,color:T.textSub}}>{green} complete</span></div>
            <div style={{fontSize:11,color:T.textHint}}>of {total} lessons</div>
          </div>
          {total>0&&<div style={{marginTop:8,height:5,width:160,background:T.border,borderRadius:3,overflow:"hidden"}}>
            <div style={{height:"100%",background:color,width:`${Math.round((green/Math.max(total,1))*100)}%`}}/>
          </div>}
        </div>
        <div style={{fontSize:11,fontWeight:800,padding:"4px 12px",borderRadius:12,background:`${statusInfo.color}20`,color:statusInfo.color}}>{statusInfo.label}</div>
      </div>

      {/* Unit fields */}
      <Section label="Learning Outcomes" value={unit.outcomes}/>
      {(unit.level==="medium"||unit.level==="full")&&<>
        <Section label="Key Vocabulary" value={unit.keyVocab}/>
        {unit.assessmentDate&&<div style={{marginBottom:16}}>
          <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:6}}>Assessment</div>
          <div style={{background:"#fef3c7",border:"1px solid #fde68a",borderRadius:10,padding:"10px 14px"}}>
            <div style={{fontWeight:700,color:"#92400e"}}>{unit.assessmentType||"Assessment"}</div>
            <div style={{fontSize:12,color:"#a16207",marginTop:2}}>📅 {formatDate(unit.assessmentDate)}</div>
          </div>
        </div>}
        <Section label="Resources" value={unit.resources}/>
      </>}
      {unit.level==="full"&&<>
        <Section label="Curriculum Links" value={unit.curriculumLinks}/>
        <Section label="Differentiation" value={unit.differentiation}/>
      </>}

      {/* Lessons in this unit — all occurrences in date order */}
      {unitOccurrences.length>0&&<>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,margin:"16px 0 8px"}}>
          Lessons in this unit ({unitOccurrences.length})
        </div>
        {unitOccurrences.map(({key,date,period,lesson,note},idx)=>{
          const isPast=date<todayISO();
          const isToday=date===todayISO();
          return<div key={`${key}_${date}`} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:10,padding:"10px 14px",marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer",borderLeft:`3px solid ${color}`,opacity:isPast?0.7:1}} onClick={()=>push({name:"planPage",key,period,lesson})}>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <div style={{fontSize:11,fontWeight:700,color:T.textHint,textTransform:"uppercase"}}>{period.label}</div>
                {isToday&&<div style={{fontSize:9,fontWeight:800,background:T.accent,color:"white",padding:"1px 5px",borderRadius:4}}>Today</div>}
                {isPast&&<div style={{fontSize:9,color:T.textHint}}>past</div>}
              </div>
              <div style={{fontWeight:700,fontSize:14,color:T.text,marginTop:1}}>📅 {formatDate(date)}</div>
              {note.objective&&<div style={{fontSize:11,color:T.textSub,marginTop:3,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:220}}>🎯 {note.objective}</div>}
            </div>
            <TrafficDot status={planStatus(note)} size={10}/>
          </div>;
        })}
      </>}

      {/* Danger zone */}
      <div style={{marginTop:24,paddingTop:16,borderTop:`1px solid ${T.border}`}}>
        <button style={{...OutBtn(T),color:"#dc2626",borderColor:"#fca5a5",fontSize:13}} onClick={deleteUnit}>Delete Unit</button>
      </div>
    </div>
  </div>;
}

// ── UNIT EDITOR PAGE ──────────────────────────────────────────────────────────
function UnitEditorPage({unit,classInfo,T,fs,getClassColor,units,setUnits,push,pop,onSave,schoolData,structure}){
  const classColor=getClassColor({className:classInfo.className});
  const isNew=!unit;
  const[form,setForm]=useState(unit||{
    id:`unit_${Date.now()}`,
    className:classInfo.className,
    subdivisionType:"Unit",
    title:"",color:classColor,
    level:"light",status:"planning",
    outcomes:"",dateStart:"",dateEnd:"",
    keyVocab:"",assessmentDate:"",assessmentType:"",resources:"",
    curriculumLinks:"",differentiation:"",
    lessonKeys:[],
  });

  // Auto-assign lessons from date range
  const autoAssignFromDates=(startDate,endDate)=>{
    if(!startDate||!endDate||!schoolData?.termStart)return;
    const assigned=[];
    classInfo.slots.forEach(({key,dayNum,period})=>{
      const dates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]);
      dates.forEach(date=>{
        if(date<startDate||date>endDate)return;
        const occKey=`${key}_${date}`;
        const inOtherUnit=units.filter(u=>u.id!==form.id).some(u=>u.lessonKeys?.includes(occKey));
        if(!inOtherUnit)assigned.push(occKey);
      });
    });
    setForm(f=>({...f,lessonKeys:assigned}));
  };

  // Lesson assignment — show all slots for this class
  const allSlots=classInfo.slots;
  const toggleSlot=(key)=>{
    setForm(f=>({...f,lessonKeys:f.lessonKeys.includes(key)?f.lessonKeys.filter(k=>k!==key):[...f.lessonKeys,key]}));
  };

  const canSave=form.title.trim();

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>
    <PageHeader title={isNew?"New Unit":"Edit Unit"} T={T} onBack={pop}/>
    <div style={{flex:1,overflowY:"auto",padding:"12px 16px 24px"}}>

      {/* Level picker */}
      <div style={{marginBottom:12}}>
        <div style={{fontSize:11,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Detail Level</div>
        <div style={{display:"flex",gap:8}}>
          {UNIT_LEVELS.map(l=>(
            <button key={l.id} onClick={()=>setForm(f=>({...f,level:l.id}))} style={{flex:1,padding:"10px 6px",borderRadius:10,border:`1.5px solid ${form.level===l.id?classColor:T.border}`,background:form.level===l.id?`${classColor}12`:"transparent",cursor:"pointer",textAlign:"center"}}>
              <div style={{fontSize:18,marginBottom:4}}>{l.icon}</div>
              <div style={{fontSize:12,fontWeight:700,color:form.level===l.id?classColor:T.text}}>{l.label}</div>
              <div style={{fontSize:10,color:T.textHint,marginTop:2}}>{l.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <Card T={T} title="Unit Details">
        <Lbl T={T}>Type</Lbl>
        <div style={{display:"flex",gap:6,marginBottom:8,flexWrap:"wrap"}}>
          {SUBDIVISION_TYPES.map(t=>(
            <button key={t} onClick={()=>setForm(f=>({...f,subdivisionType:t}))} style={{padding:"5px 14px",borderRadius:20,border:`1.5px solid ${form.subdivisionType===t?classColor:T.border}`,background:form.subdivisionType===t?`${classColor}15`:"transparent",color:form.subdivisionType===t?classColor:T.textSub,fontWeight:700,fontSize:12,cursor:"pointer"}}>
              {t}
            </button>
          ))}
        </div>

        <Lbl T={T}>Title</Lbl>
        <input style={Inp(T)} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder={`e.g. ${form.subdivisionType||"Unit"} 1 — An Inspector Calls`}/>

        <Lbl T={T}>Colour</Lbl>
        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:4}}>
          {["#4F86C6","#E07B54","#5BAD72","#C46BB0","#D4A843","#5BB8C4","#C45E5E","#7B7BC4","#1e3a5f","#16a34a","#dc2626","#7c3aed"].map(c=>(
            <div key={c} onClick={()=>setForm(f=>({...f,color:c}))} style={{width:26,height:26,borderRadius:"50%",background:c,cursor:"pointer",border:form.color===c?`3px solid ${T.text}`:`2px solid ${T.border}`,boxSizing:"border-box",transform:form.color===c?"scale(1.2)":"scale(1)",transition:"transform 0.1s"}}/>
          ))}
        </div>

        <Lbl T={T}>Status</Lbl>
        <div style={{display:"flex",gap:8,marginTop:4}}>
          {UNIT_STATUS.map(s=>(
            <button key={s.id} onClick={()=>setForm(f=>({...f,status:s.id}))} style={{flex:1,padding:"7px",borderRadius:8,border:`1.5px solid ${form.status===s.id?s.color:T.border}`,background:form.status===s.id?`${s.color}15`:"transparent",color:form.status===s.id?s.color:T.textSub,fontWeight:700,fontSize:12,cursor:"pointer"}}>{s.label}</button>
          ))}
        </div>

        <div style={{display:"flex",gap:12,marginTop:4}}>
          <div style={{flex:1}}><Lbl T={T}>Start Date</Lbl><input style={Inp(T)} type="date" value={form.dateStart} onChange={e=>{const v=e.target.value;setForm(f=>({...f,dateStart:v}));if(v&&form.dateEnd)autoAssignFromDates(v,form.dateEnd);}}/></div>
          <div style={{flex:1}}><Lbl T={T}>End Date</Lbl><input style={Inp(T)} type="date" value={form.dateEnd} onChange={e=>{const v=e.target.value;setForm(f=>({...f,dateEnd:v}));if(form.dateStart&&v)autoAssignFromDates(form.dateStart,v);}}/></div>
        </div>
        {form.dateStart&&form.dateEnd&&<div style={{marginTop:6,fontSize:12,color:T.textHint}}>
          {form.lessonKeys.length} lesson{form.lessonKeys.length!==1?"s":""} auto-assigned from date range — adjust below if needed
        </div>}
      </Card>

      {/* Outcomes — all levels */}
      <Card T={T} title="Learning Outcomes">
        <textarea style={{...Inp(T),minHeight:80,resize:"vertical"}} value={form.outcomes} onChange={e=>setForm(f=>({...f,outcomes:e.target.value}))} placeholder="What will students know and be able to do by the end of this unit?"/>
      </Card>

      {/* Medium+ fields */}
      {(form.level==="medium"||form.level==="full")&&<>
        <Card T={T} title="Key Vocabulary">
          <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.keyVocab||""} onChange={e=>setForm(f=>({...f,keyVocab:e.target.value}))} placeholder="Key terms and definitions..."/>
        </Card>
        <Card T={T} title="Assessment">
          <Lbl T={T}>Assessment Type</Lbl>
          <input style={Inp(T)} value={form.assessmentType||""} onChange={e=>setForm(f=>({...f,assessmentType:e.target.value}))} placeholder="e.g. End of unit test, Project, Essay"/>
          <Lbl T={T}>Assessment Date</Lbl>
          <input style={Inp(T)} type="date" value={form.assessmentDate||""} onChange={e=>setForm(f=>({...f,assessmentDate:e.target.value}))}/>
        </Card>
        <Card T={T} title="Resources">
          <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.resources||""} onChange={e=>setForm(f=>({...f,resources:e.target.value}))} placeholder="Textbooks, websites, materials..."/>
        </Card>
      </>}

      {/* Full scheme fields */}
      {form.level==="full"&&<>
        <Card T={T} title="Curriculum Links">
          <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.curriculumLinks||""} onChange={e=>setForm(f=>({...f,curriculumLinks:e.target.value}))} placeholder="Curriculum strands, standards, outcomes..."/>
        </Card>
        <Card T={T} title="Differentiation">
          <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.differentiation||""} onChange={e=>setForm(f=>({...f,differentiation:e.target.value}))} placeholder="Support and extension strategies for the unit..."/>
        </Card>
      </>}

      {/* Lesson assignment — show actual dated occurrences */}
      {(()=>{
        // Build all dated occurrences for this class, filtered to date range if set
        const occs=[];
        if(schoolData?.termStart){
          allSlots.forEach(({key,dayNum,period})=>{
            const dates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]);
            dates.forEach(date=>{
              if(form.dateStart&&date<form.dateStart)return;
              if(form.dateEnd&&date>form.dateEnd)return;
              occs.push({key,date,period,dayNum});
            });
          });
          occs.sort((a,b)=>a.date.localeCompare(b.date)||timeToMins(a.period.start)-timeToMins(b.period.start));
        } else {
          // No term dates — fall back to cycle slots
          allSlots.forEach(({key,dayNum,period})=>occs.push({key,date:null,period,dayNum}));
        }

        const selectedCount=occs.filter(({key,date})=>form.lessonKeys.includes(date?`${key}_${date}`:key)).length;

        return<Card T={T} title={`Assign Lessons (${selectedCount} selected${form.dateStart&&form.dateEnd?" in date range":""})`}>
          {!schoolData?.termStart&&<div style={{fontSize:12,color:"#f59e0b",marginBottom:8}}>⚠ Set term dates in School Data Setup to see dated lessons.</div>}
          {form.dateStart&&form.dateEnd
            ?<div style={{fontSize:12,color:T.textSub,marginBottom:8}}>Lessons within <strong>{formatDate(form.dateStart)}</strong> → <strong>{formatDate(form.dateEnd)}</strong>. Tap to toggle.</div>
            :<div style={{fontSize:12,color:T.textSub,marginBottom:8}}>Set a start and end date above to filter lessons automatically, or select manually below.</div>
          }
          {occs.length===0&&<div style={{fontSize:12,color:T.textHint,fontStyle:"italic",padding:"8px 0"}}>No lessons found in this date range.</div>}
          {occs.map(({key,date,period},i)=>{
            const occKey=date?`${key}_${date}`:key;
            const selected=form.lessonKeys.includes(occKey);
            const otherUnit=units.filter(u=>u.id!==form.id).find(u=>u.lessonKeys?.includes(occKey));
            const toggleOcc=()=>{
              if(otherUnit)return;
              setForm(f=>({...f,lessonKeys:f.lessonKeys.includes(occKey)?f.lessonKeys.filter(k=>k!==occKey):[...f.lessonKeys,occKey]}));
            };
            return<div key={occKey} onClick={toggleOcc} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:8,marginBottom:4,background:selected?`${form.color||classColor}10`:T.surface2,border:`1px solid ${selected?form.color||classColor:T.border}`,cursor:otherUnit?"not-allowed":"pointer",opacity:otherUnit?0.5:1}}>
              <div style={{width:18,height:18,borderRadius:4,border:`2px solid ${selected?form.color||classColor:T.border}`,background:selected?form.color||classColor:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                {selected&&<div style={{width:8,height:8,borderRadius:1,background:"white"}}/>}
              </div>
              <div style={{flex:1}}>
                {date
                  ?<><div style={{fontSize:13,fontWeight:600,color:T.text}}>{formatDate(date)}</div>
                    <div style={{fontSize:11,color:T.textHint}}>{period.label} · {period.start}–{period.end}</div></>
                  :<><div style={{fontSize:13,fontWeight:600,color:T.text}}>{period.label}</div>
                    <div style={{fontSize:11,color:T.textHint}}>{period.start}–{period.end}</div></>
                }
              </div>
              {otherUnit&&<div style={{fontSize:10,color:T.textHint,flexShrink:0}}>In: {otherUnit.title}</div>}
            </div>;
          })}
          {occs.length>0&&<div style={{display:"flex",gap:8,marginTop:8}}>
            <button style={{...OutBtn(T),flex:1,justifyContent:"center",fontSize:12}} onClick={()=>{
              const keys=occs.filter(({key,date})=>!units.filter(u=>u.id!==form.id).some(u=>u.lessonKeys?.includes(date?`${key}_${date}`:key))).map(({key,date})=>date?`${key}_${date}`:key);
              setForm(f=>({...f,lessonKeys:keys}));
            }}>Select All</button>
            <button style={{...OutBtn(T),flex:1,justifyContent:"center",fontSize:12}} onClick={()=>setForm(f=>({...f,lessonKeys:[]}))}>Clear All</button>
          </div>}
        </Card>;
      })()}
    </div>

    <div style={{position:"sticky",bottom:0,background:T.surface,borderTop:`1px solid ${T.border}`,padding:"12px 16px"}}>
      <button style={{...Btn(canSave?T.primary:"#94a3b8"),width:"100%",cursor:canSave?"pointer":"default"}} onClick={()=>{if(canSave)onSave(form);}}>
        {canSave?(isNew?"Create Unit":"Save Changes"):"Enter a title first"}
      </button>
    </div>
  </div>;
}

// ── IMPORT MODAL ──────────────────────────────────────────────────────────────
function ImportModal({entries,notes,setNotes,structure,timetable,customTemplates,T,fs,onClose}){
  const today=todayISO();

  // Match each entry to a note key: className + date + period label
  const matched=React.useMemo(()=>{
    return entries.map(entry=>{
      // Find the timetable slot matching className + period
      let slotKey=null;
      structure.periods.forEach(p=>{
        if(p.label===entry.period||p.start===entry.periodStart){
          for(let d=1;d<=structure.cycleLength;d++){
            const k=`d${d}_${p.id}`;
            const l=timetable[k];
            if(l?.className===entry.className){slotKey=k;break;}
          }
        }
      });
      const noteKey=slotKey&&entry.date?`${slotKey}_${entry.date}`:slotKey||null;
      const existingNote=noteKey?(notes[noteKey]||notes[slotKey]||null):null;
      const template=getTemplate(entry.templateId,customTemplates);

      // Find conflicts: fields that have both incoming and existing content
      const conflicts=entry.fields.filter(f=>{
        const incoming=(f.value||"").trim();
        const existing=(existingNote?.[f.id]||"").trim();
        return incoming&&existing&&incoming!==existing;
      });

      return{...entry,slotKey,noteKey,existingNote,template,conflicts,
        // Default: import all, mark conflicts as "ask"
        fieldDecisions:Object.fromEntries(entry.fields.map(f=>([f.id,"overwrite"]))),
        matched:!!noteKey,
      };
    });
  },[entries,notes,structure,timetable,customTemplates]);

  const[decisions,setDecisions]=useState(()=>matched.map(m=>({
    include:m.matched,
    fieldDecisions:{...m.fieldDecisions},
  })));

  const setFieldDecision=(entryIdx,fieldId,val)=>{
    setDecisions(ds=>{const n=[...ds];n[entryIdx]={...n[entryIdx],fieldDecisions:{...n[entryIdx].fieldDecisions,[fieldId]:val}};return n;});
  };
  const setInclude=(entryIdx,val)=>{
    setDecisions(ds=>{const n=[...ds];n[entryIdx]={...n[entryIdx],include:val};return n;});
  };

  const totalIncluded=decisions.filter(d=>d.include).length;
  const unmatched=matched.filter(m=>!m.matched).length;

  const handleImport=()=>{
    setNotes(prev=>{
      const next={...prev};
      matched.forEach((m,i)=>{
        if(!decisions[i].include||!m.noteKey)return;
        const existing=next[m.noteKey]||next[m.slotKey]||{};
        const incoming={...existing,_templateId:m.templateId};
        m.fields.forEach(f=>{
          const val=(f.value||"").trim();
          if(!val)return; // skip empty incoming
          const dec=decisions[i].fieldDecisions[f.id];
          const hasExisting=(existing[f.id]||"").trim();
          if(!hasExisting||dec==="overwrite"){
            incoming[f.id]=f.value;
          }
          // dec==="keep" → don't touch existing
        });
        next[m.noteKey]=incoming;
      });
      return next;
    });
    onClose();
  };

  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:900}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{fontFamily:"'Nunito','Segoe UI',sans-serif",background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"90vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.2)"}}>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`}}>
        <div>
          <div style={{fontWeight:800,fontSize:17,color:T.text}}>📥 Import Plans</div>
          <div style={{fontSize:12,color:T.textSub,marginTop:2}}>{matched.length} lesson{matched.length!==1?"s":""} found · {totalIncluded} to import{unmatched>0?` · ⚠ ${unmatched} unmatched`:""}</div>
        </div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
      </div>

      {/* Entry list */}
      <div style={{flex:1,overflowY:"auto",padding:"8px 0"}}>
        {matched.map((m,i)=>(
          <div key={i} style={{borderBottom:`1px solid ${T.border}`,padding:"12px 20px"}}>

            {/* Entry header with include toggle */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14,color:m.matched?T.text:T.textHint}}>
                  {m.className} · {m.period}
                </div>
                <div style={{fontSize:12,color:T.textSub}}>{m.date?formatDate(m.date):""}</div>
                {!m.matched&&<div style={{fontSize:11,color:"#dc2626",marginTop:2}}>⚠ No matching lesson found in timetable</div>}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                {m.matched&&<Toggle value={decisions[i].include} onChange={v=>setInclude(i,v)} accent={T.accent}/>}
                {!m.matched&&<span style={{fontSize:11,color:"#dc2626",fontWeight:700}}>Skip</span>}
              </div>
            </div>

            {/* Field preview + conflict resolution */}
            {decisions[i].include&&m.fields.filter(f=>(f.value||"").trim()).map(f=>{
              const incoming=(f.value||"").trim();
              const existing=(m.existingNote?.[f.id]||"").trim();
              const isConflict=incoming&&existing&&incoming!==existing;
              const dec=decisions[i].fieldDecisions[f.id];

              return<div key={f.id} style={{marginBottom:8,padding:"8px 10px",borderRadius:8,background:isConflict?"#fef9c3":T.surface2,border:`1px solid ${isConflict?"#fde68a":T.border}`}}>
                <div style={{fontSize:11,fontWeight:700,color:T.textHint,textTransform:"uppercase",letterSpacing:0.4,marginBottom:4}}>{f.label}</div>
                <div style={{fontSize:13,color:T.text,marginBottom:isConflict?8:0}}>{incoming}</div>
                {isConflict&&<>
                  <div style={{fontSize:11,color:"#92400e",marginBottom:6}}>⚡ Conflicts with existing: <em>"{existing.length>60?existing.slice(0,60)+"…":existing}"</em></div>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={()=>setFieldDecision(i,f.id,"overwrite")} style={{flex:1,padding:"5px",borderRadius:6,border:`1.5px solid ${dec==="overwrite"?"#4F86C6":T.border}`,background:dec==="overwrite"?"#eff6ff":"transparent",color:dec==="overwrite"?"#1d4ed8":T.textSub,fontWeight:700,fontSize:11,cursor:"pointer"}}>Use imported</button>
                    <button onClick={()=>setFieldDecision(i,f.id,"keep")} style={{flex:1,padding:"5px",borderRadius:6,border:`1.5px solid ${dec==="keep"?"#16a34a":T.border}`,background:dec==="keep"?"#f0fdf4":"transparent",color:dec==="keep"?"#16a34a":T.textSub,fontWeight:700,fontSize:11,cursor:"pointer"}}>Keep existing</button>
                  </div>
                </>}
              </div>;
            })}

          </div>
        ))}
        {matched.length===0&&<div style={{textAlign:"center",padding:"40px 20px",color:T.textHint}}>No lessons found in this file.</div>}
      </div>

      {/* Footer */}
      <div style={{padding:"12px 20px",borderTop:`1px solid ${T.border}`,display:"flex",gap:8}}>
        <button style={{flex:1,padding:"11px",background:T.surface2,border:`1px solid ${T.border}`,borderRadius:12,fontWeight:700,cursor:"pointer",color:T.textSub,fontSize:14}} onClick={onClose}>Cancel</button>
        <button
          style={{flex:2,padding:"12px",background:totalIncluded>0?"#1e3a5f":"#94a3b8",color:"white",border:"none",borderRadius:12,fontWeight:800,cursor:totalIncluded>0?"pointer":"default",fontSize:14,transition:"background 0.2s"}}
          onClick={totalIncluded>0?handleImport:undefined}
        >
          {totalIncluded>0?`Import ${totalIncluded} plan${totalIncluded!==1?"s":""}  →`:"Nothing selected"}
        </button>
      </div>
    </div>
  </div>;
}

// ── ROLLOVER MODAL ────────────────────────────────────────────────────────────
function RolloverModal({T,fs,currentSd,onConfirm,onClose}){
  const[newSd,setNewSd]=useState({
    termStart:"",termEnd:"",holidays:[],saved:true,
  });
  const[keepTimetable,setKeepTimetable]=useState(true);
  const[keepPlans,setKeepPlans]=useState(true);
  const[newH,setNewH]=useState({label:"",start:"",end:""});
  const[step,setStep]=useState(1); // 1=dates, 2=holidays, 3=options

  const canNext1=newSd.termStart&&newSd.termEnd&&newSd.termStart<newSd.termEnd;

  const handleConfirm=()=>{
    onConfirm(newSd,keepPlans,keepTimetable);
  };

  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:2000}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{fontFamily:"'Nunito','Segoe UI',sans-serif",background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"85vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.2)"}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`}}>
        <div>
          <div style={{fontWeight:800,fontSize:17,color:T.text}}>🔄 New Term Rollover</div>
          <div style={{fontSize:12,color:T.textSub,marginTop:2}}>Step {step} of 3</div>
        </div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
      </div>

      {/* Step indicator */}
      <div style={{display:"flex",padding:"10px 20px",gap:6}}>
        {["Term Dates","Holidays","Options"].map((s,i)=>(
          <div key={i} style={{flex:1,textAlign:"center"}}>
            <div style={{height:3,borderRadius:2,background:step>i?"#1d4ed8":T.border,transition:"background 0.2s",marginBottom:4}}/>
            <div style={{fontSize:10,color:step===i+1?"#1d4ed8":T.textHint,fontWeight:step===i+1?700:400}}>{s}</div>
          </div>
        ))}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"8px 20px 16px"}}>

        {/* Step 1 — New term dates */}
        {step===1&&<>
          <div style={{fontSize:13,color:T.textSub,marginBottom:16,padding:"10px 14px",background:T.surface2,borderRadius:10}}>
            <div style={{fontWeight:700,color:T.text,marginBottom:4}}>Current term</div>
            <div>📅 {currentSd.termStart} → {currentSd.termEnd}</div>
            {currentSd.holidays?.length>0&&<div>🏖 {currentSd.holidays.length} holiday period(s)</div>}
          </div>
          <Lbl T={T}>New Term Start Date</Lbl>
          <input style={Inp(T)} type="date" value={newSd.termStart} onChange={e=>setNewSd(d=>({...d,termStart:e.target.value}))} min={currentSd.termEnd}/>
          <Lbl T={T}>New Term End Date</Lbl>
          <input style={Inp(T)} type="date" value={newSd.termEnd} onChange={e=>setNewSd(d=>({...d,termEnd:e.target.value}))} min={newSd.termStart}/>
          {!canNext1&&newSd.termStart&&newSd.termEnd&&<div style={{fontSize:12,color:"#dc2626",marginTop:6}}>End date must be after start date.</div>}
        </>}

        {/* Step 2 — Holidays */}
        {step===2&&<>
          <div style={{fontSize:13,color:T.textSub,marginBottom:12}}>Add holidays for the new term (optional).</div>
          {(newSd.holidays||[]).map(h=>(
            <div key={h.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:T.surface2,borderRadius:8,padding:"8px 12px",marginBottom:6}}>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:T.text}}>{h.label}</div>
                <div style={{fontSize:12,color:T.textSub}}>{h.start}{h.end&&h.end!==h.start?` → ${h.end}`:""}</div>
              </div>
              <button style={{background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:6,padding:"4px 8px",cursor:"pointer",fontSize:12}} onClick={()=>setNewSd(d=>({...d,holidays:d.holidays.filter(x=>x.id!==h.id)}))}>Remove</button>
            </div>
          ))}
          <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
            <input style={{...Inp(T),flex:2,minWidth:100,marginTop:0}} placeholder="Label" value={newH.label} onChange={e=>setNewH(h=>({...h,label:e.target.value}))}/>
            <input style={{...Inp(T),flex:1,minWidth:100,marginTop:0}} type="date" value={newH.start} min={newSd.termStart} max={newSd.termEnd} onChange={e=>setNewH(h=>({...h,start:e.target.value}))}/>
            <input style={{...Inp(T),flex:1,minWidth:90,marginTop:0}} type="date" value={newH.end} min={newH.start||newSd.termStart} max={newSd.termEnd} onChange={e=>setNewH(h=>({...h,end:e.target.value}))}/>
            <button style={{...Btn(T.accent),padding:"8px 12px"}} onClick={()=>{if(!newH.label||!newH.start)return;setNewSd(d=>({...d,holidays:[...(d.holidays||[]),{...newH,id:Date.now()}]}));setNewH({label:"",start:"",end:""});}}>+ Add</button>
          </div>
        </>}

        {/* Step 3 — What to keep */}
        {step===3&&<>
          <div style={{fontSize:13,color:T.textSub,marginBottom:16}}>Choose what to carry over into the new term:</div>
          {[
            {label:"Keep timetable",desc:"Same classes, subjects and rooms in each slot",val:keepTimetable,set:setKeepTimetable},
            {label:"Keep lesson plans",desc:"Retain all existing lesson plan content",val:keepPlans,set:setKeepPlans,warn:"Clearing plans cannot be undone"},
          ].map(({label,desc,val,set,warn})=>(
            <div key={label} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"12px 14px",background:T.surface2,borderRadius:10,marginBottom:10,border:`1px solid ${T.border}`}}>
              <div style={{flex:1,marginRight:12}}>
                <div style={{fontWeight:700,fontSize:14,color:T.text}}>{label}</div>
                <div style={{fontSize:12,color:T.textSub,marginTop:2}}>{desc}</div>
                {!val&&warn&&<div style={{fontSize:11,color:"#dc2626",marginTop:4,fontWeight:700}}>⚠ {warn}</div>}
              </div>
              <Toggle value={val} onChange={set} accent="#1d4ed8"/>
            </div>
          ))}
          <div style={{padding:"12px 14px",background:"#eff6ff",borderRadius:10,border:"1px solid #bfdbfe",fontSize:13,color:"#1d4ed8",lineHeight:1.6}}>
            <div style={{fontWeight:700,marginBottom:4}}>Summary</div>
            <div>📅 {newSd.termStart} → {newSd.termEnd}</div>
            {newSd.holidays?.length>0&&<div>🏖 {newSd.holidays.length} holiday period(s)</div>}
            <div>{keepTimetable?"✓ Timetable kept":"✕ Timetable cleared"}</div>
            <div>{keepPlans?"✓ Lesson plans kept":"✕ Lesson plans cleared"}</div>
          </div>
        </>}
      </div>

      {/* Footer nav */}
      <div style={{padding:"12px 20px",borderTop:`1px solid ${T.border}`,display:"flex",gap:8}}>
        {step>1&&<button style={{...OutBtn(T),flex:1,justifyContent:"center"}} onClick={()=>setStep(s=>s-1)}>← Back</button>}
        {step<3&&<button style={{...Btn(canNext1||step>1?"#1d4ed8":"#94a3b8"),flex:2,cursor:(canNext1||step>1)?"pointer":"default"}} onClick={()=>{if(step===1&&!canNext1)return;setStep(s=>s+1);}}>Next →</button>}
        {step===3&&<button style={{...Btn("#1d4ed8"),flex:2}} onClick={handleConfirm}>Start New Term ✓</button>}
      </div>
    </div>
  </div>;
}

// ── COPY PLAN MODAL ───────────────────────────────────────────────────────────
function CopyPlanModal({form,currentDate,sourceClass,classes,timetable,notes,setNotes,schoolData,structure,T,fs,onClose}){
  const[step,setStep]=useState(1);        // 1=pick class, 2=pick slot
  const[targetClass,setTargetClass]=useState(null);
  const[copied,setCopied]=useState(false);

  // Other classes (not the source)
  const otherClasses=classes.filter(c=>c.className!==sourceClass);

  // Get all lesson occurrences for the target class, sorted by date,
  // excluding slots that already have plan content
  const targetOccurrences=React.useMemo(()=>{
    if(!targetClass||!schoolData?.termStart)return[];
    const entries=[];
    structure.periods.forEach(p=>{
      if(p.type!=="lesson")return;
      for(let d=1;d<=structure.cycleLength;d++){
        const k=`d${d}_${p.id}`;
        const l=timetable[k];
        if(l?.className===targetClass.className){
          const dates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,d,schoolData.holidays||[]);
          dates.forEach(date=>{
            const dateNoteKey=`${k}_${date}`;
            const existingNote=notes[dateNoteKey]||notes[k]||{};
            const hasContent=!!(existingNote.objective||existingNote.materials||existingNote.starter);
            entries.push({key:k,date,period:p,lesson:l,noteKey:dateNoteKey,hasContent});
          });
        }
      }
    });
    entries.sort((a,b)=>a.date.localeCompare(b.date)||timeToMins(a.period.start)-timeToMins(b.period.start));
    return entries;
  },[targetClass,timetable,notes,schoolData,structure]);

  const availableSlots=targetOccurrences.filter(o=>!o.hasContent);
  const[selectedSlot,setSelectedSlot]=useState(null);

  const handleCopy=()=>{
    if(!selectedSlot)return;
    // Copy form fields to target note key, preserving _templateId
    setNotes(p=>({...p,[selectedSlot.noteKey]:{...form}}));
    setCopied(true);
    setTimeout(()=>{setCopied(false);onClose();},1200);
  };

  return<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:700}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"85vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.2)"}}>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`}}>
        <div>
          <div style={{fontWeight:800,fontSize:16,color:T.text}}>📋 Copy Plan to Another Class</div>
          <div style={{fontSize:12,color:T.textSub,marginTop:2}}>Step {step} of 2 · {step===1?"Select target class":"Select target lesson"}</div>
        </div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
      </div>

      {/* Step indicator */}
      <div style={{display:"flex",padding:"8px 20px 0",gap:6}}>
        {["Target Class","Target Lesson"].map((s,i)=>(
          <div key={i} style={{flex:1}}>
            <div style={{height:3,borderRadius:2,background:step>i?"#1e3a5f":T.border,marginBottom:4,transition:"background 0.2s"}}/>
            <div style={{fontSize:10,color:step===i+1?T.text:T.textHint,fontWeight:step===i+1?700:400}}>{s}</div>
          </div>
        ))}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"12px 20px 16px"}}>

        {/* Step 1 — pick target class */}
        {step===1&&<>
          <div style={{fontSize:13,color:T.textSub,marginBottom:12}}>Choose the class to copy this plan into:</div>
          {otherClasses.length===0&&<div style={{textAlign:"center",padding:"30px",color:T.textHint}}>No other classes found in your timetable.</div>}
          {otherClasses.map(cls=>(
            <div key={cls.className} onClick={()=>setTargetClass(cls)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 14px",borderRadius:10,marginBottom:8,cursor:"pointer",border:`1.5px solid ${targetClass?.className===cls.className?"#1e3a5f":T.border}`,background:targetClass?.className===cls.className?"#eff6ff":T.surface}}>
              <div>
                <div style={{fontWeight:700,fontSize:15,color:T.text}}>{cls.className}</div>
                <div style={{fontSize:12,color:T.textSub,marginTop:2}}>{cls.subject}{cls.room?` · ${cls.room}`:""} · {cls.slots.length} lesson slot{cls.slots.length!==1?"s":""}</div>
              </div>
              {targetClass?.className===cls.className&&<span style={{color:"#1e3a5f",fontSize:16}}>✓</span>}
            </div>
          ))}
        </>}

        {/* Step 2 — pick target slot */}
        {step===2&&<>
          <div style={{fontSize:13,color:T.textSub,marginBottom:4}}>Copying into <strong>{targetClass?.className}</strong>. Select an empty lesson slot:</div>
          <div style={{fontSize:11,color:T.textHint,marginBottom:12}}>Slots with existing plans are hidden.</div>
          {availableSlots.length===0&&<div style={{textAlign:"center",padding:"30px",color:T.textHint}}>
            <div style={{fontSize:32,marginBottom:8}}>🎉</div>
            All lessons for {targetClass?.className} already have plans.
          </div>}
          {availableSlots.map(slot=>(
            <div key={`${slot.key}_${slot.date}`} onClick={()=>setSelectedSlot(slot)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",borderRadius:10,marginBottom:6,cursor:"pointer",border:`1.5px solid ${selectedSlot?.noteKey===slot.noteKey?"#1e3a5f":T.border}`,background:selectedSlot?.noteKey===slot.noteKey?"#eff6ff":T.surface}}>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:T.text}}>📅 {formatDate(slot.date)}</div>
                <div style={{fontSize:12,color:T.textSub,marginTop:1}}>{slot.period.label} · {slot.period.start}–{slot.period.end}</div>
              </div>
              {selectedSlot?.noteKey===slot.noteKey&&<span style={{color:"#1e3a5f",fontSize:16}}>✓</span>}
            </div>
          ))}
        </>}
      </div>

      {/* Footer */}
      <div style={{padding:"12px 20px",borderTop:`1px solid ${T.border}`,display:"flex",gap:8}}>
        {step===1&&<>
          <button style={{...OutBtn(T),flex:1,justifyContent:"center"}} onClick={onClose}>Cancel</button>
          <button style={{...Btn(targetClass?"#1e3a5f":"#94a3b8"),flex:2,cursor:targetClass?"pointer":"default"}} onClick={()=>{if(targetClass)setStep(2);}}>Next →</button>
        </>}
        {step===2&&<>
          <button style={{...OutBtn(T),flex:1,justifyContent:"center"}} onClick={()=>{setStep(1);setSelectedSlot(null);}}>← Back</button>
          <button style={{...Btn(copied?"#16a34a":selectedSlot?"#1e3a5f":"#94a3b8"),flex:2,cursor:selectedSlot?"pointer":"default",transition:"background 0.2s"}} onClick={selectedSlot?handleCopy:undefined}>
            {copied?"✓ Copied!":selectedSlot?"Copy Plan →":"Select a slot first"}
          </button>
        </>}
      </div>
    </div>
  </div>;
}

// ── MEETING MODAL ─────────────────────────────────────────────────────────────
function MeetingModal({date,meeting,meetings,setMeetings,schoolData,T,fs,onClose}){
  const isNew=!meeting;
  const[selectedDate,setSelectedDate]=useState(meeting?.date||date);
  const[form,setForm]=useState({
    id:meeting?.id||`mtg_${Date.now()}`,
    title:meeting?.title||"",
    startTime:meeting?.startTime||"",
    endTime:meeting?.endTime||"",
    location:meeting?.location||"",
    notes:meeting?.notes||"",
  });
  const[saved,setSaved]=useState(false);
  const[recurOpen,setRecurOpen]=useState(false);
  const[recurMode,setRecurMode]=useState(null); // null | "weekly" | "specific"
  const[specificDates,setSpecificDates]=useState([]);
  const[newSpecDate,setNewSpecDate]=useState("");
  const canSave=form.title.trim()&&form.startTime&&form.endTime;
  const showRecur=form.title.trim()&&form.startTime&&form.endTime;

  // Compute extra dates for recurrence preview
  const computeExtraDates=()=>{
    if(!recurMode||!schoolData?.termStart||!schoolData?.termEnd)return[];
    if(recurMode==="specific")return specificDates.filter(d=>d!==selectedDate);
    // weekly — same weekday from selectedDate through term end
    const start=parseLocalDate(selectedDate);
    const termEnd=parseLocalDate(schoolData.termEnd);
    const holidayRanges=(schoolData.holidays||[]).map(h=>({s:parseLocalDate(h.start),e:parseLocalDate(h.end||h.start)}));
    const isHoliday=d=>{const dl=localISO(d);return holidayRanges.some(r=>dl>=localISO(r.s)&&dl<=localISO(r.e));};
    const dow=start.getDay();
    const dates=[];
    const cur=new Date(start);
    cur.setDate(cur.getDate()+7);
    while(localISO(cur)<=localISO(termEnd)){
      if(cur.getDay()===dow&&!isHoliday(cur))dates.push(localISO(cur));
      cur.setDate(cur.getDate()+7);
    }
    return dates;
  };
  const extraDates=recurMode?computeExtraDates():[];

  const handleSave=()=>{
    if(!canSave)return;
    setMeetings(prev=>{
      const next={...prev};
      // Remove from old date if edited
      if(!isNew&&selectedDate!==date){
        next[date]=(next[date]||[]).filter(m=>m.id!==form.id);
        if(next[date].length===0)delete next[date];
      }
      // Save primary meeting
      const list=[...(next[selectedDate]||[])];
      const idx=list.findIndex(m=>m.id===form.id);
      if(idx>=0)list[idx]=form; else list.push(form);
      next[selectedDate]=list;
      // Save recurring instances with unique IDs
      extraDates.forEach(d=>{
        const instance={...form,id:`mtg_${Date.now()}_${d}`};
        next[d]=[...(next[d]||[]),instance];
      });
      return next;
    });
    setSaved(true);
    setTimeout(onClose,800);
  };

  const handleDelete=()=>{
    setMeetings(prev=>{
      const list=(prev[selectedDate]||[]).filter(m=>m.id!==form.id);
      const next={...prev};
      if(list.length===0)delete next[selectedDate]; else next[selectedDate]=list;
      return next;
    });
    onClose();
  };

  const accentColor="#4F86C6";

  return<div style={{fontFamily:"'Nunito','Segoe UI',sans-serif",position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:800}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"85vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.2)"}}>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`,borderTop:"4px solid #4F86C6",borderRadius:"16px 16px 0 0"}}>
        <div style={{fontWeight:800,fontSize:16,color:T.text}}>👥 {isNew?"Add Meeting":"Edit Meeting"}</div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"12px 20px 8px"}}>
        {/* Date */}
        <Lbl T={T}>Date</Lbl>
        <input style={Inp(T)} type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/>

        {/* Title */}
        <Lbl T={T}>Meeting Title *</Lbl>
        <input style={Inp(T)} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="e.g. Staff meeting, Parent consultation, CPD session"/>

        {/* Times */}
        <div style={{display:"flex",gap:12}}>
          <div style={{flex:1}}>
            <Lbl T={T}>Start Time *</Lbl>
            <input style={Inp(T)} type="time" value={form.startTime} onChange={e=>setForm(f=>({...f,startTime:e.target.value}))}/>
          </div>
          <div style={{flex:1}}>
            <Lbl T={T}>End Time *</Lbl>
            <input style={Inp(T)} type="time" value={form.endTime} onChange={e=>setForm(f=>({...f,endTime:e.target.value}))}/>
          </div>
        </div>

        {/* Location */}
        <Lbl T={T}>Location</Lbl>
        <input style={Inp(T)} value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))} placeholder="e.g. Room 12, Staff room, Online"/>

        {/* Notes */}
        <Lbl T={T}>Notes</Lbl>
        <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Agenda, preparation notes..."/>

        {/* Recurrence — shown once title + times are filled */}
        {showRecur&&<div style={{marginTop:12,borderRadius:10,border:`1px solid ${T.border}`,overflow:"hidden"}}>
          <button style={{width:"100%",padding:"9px 14px",background:recurOpen?T.surface2:"transparent",border:"none",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",color:recurMode?accentColor:T.textSub,fontWeight:recurMode?700:400,fontSize:13,fontFamily:"inherit"}} onClick={()=>setRecurOpen(r=>!r)}>
            <span>{recurMode==="weekly"
              ?`🔁 Repeats weekly (${extraDates.length} more)`
              :recurMode==="specific"
              ?`🔁 Specific dates (${extraDates.length} more)`
              :"🔁 Does this meeting repeat?"}</span>
            <span style={{fontSize:11,color:T.textHint}}>{recurOpen?"▲":"▼"}</span>
          </button>

          {recurOpen&&<div style={{padding:"10px 14px",borderTop:`1px solid ${T.border}`,background:T.surface2}}>
            <div style={{fontSize:11,color:T.textSub,marginBottom:8}}>Also add this meeting on:</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {[
                {id:null,label:"This date only",desc:""},
                {id:"weekly",label:"Every week — same day",desc:selectedDate?`Every ${parseLocalDate(selectedDate)?.toLocaleDateString("en-IE",{weekday:"long"})} until end of term`:""},
                {id:"specific",label:"Specific dates",desc:"Choose individual dates"},
              ].map(opt=>(
                <div key={String(opt.id)} onClick={()=>setRecurMode(opt.id)} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 10px",borderRadius:8,background:recurMode===opt.id?`${accentColor}15`:T.surface,border:`1px solid ${recurMode===opt.id?accentColor:T.border}`,cursor:"pointer"}}>
                  <div style={{width:16,height:16,borderRadius:"50%",border:`2px solid ${recurMode===opt.id?accentColor:T.border}`,background:recurMode===opt.id?accentColor:"transparent",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    {recurMode===opt.id&&<div style={{width:6,height:6,borderRadius:"50%",background:"white"}}/>}
                  </div>
                  <div>
                    <div style={{fontSize:13,fontWeight:recurMode===opt.id?700:400,color:recurMode===opt.id?accentColor:T.text}}>{opt.label}</div>
                    {opt.desc&&<div style={{fontSize:11,color:T.textHint}}>{opt.desc}</div>}
                  </div>
                </div>
              ))}
            </div>

            {/* Specific date picker */}
            {recurMode==="specific"&&<div style={{marginTop:10}}>
              <div style={{display:"flex",gap:8,marginBottom:6}}>
                <input style={{...Inp(T),flex:1,marginTop:0}} type="date" value={newSpecDate} min={selectedDate} onChange={e=>setNewSpecDate(e.target.value)}/>
                <button style={{...Btn(accentColor),padding:"8px 14px",flexShrink:0}} onClick={()=>{if(newSpecDate&&!specificDates.includes(newSpecDate)&&newSpecDate!==selectedDate){setSpecificDates(d=>[...d,newSpecDate].sort());setNewSpecDate("");}}}>+ Add</button>
              </div>
              {specificDates.map(d=>(
                <div key={d} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"5px 10px",background:T.surface,borderRadius:8,marginBottom:4,border:`1px solid ${T.border}`}}>
                  <span style={{fontSize:13,color:T.text}}>{formatDate(d)}</span>
                  <button style={{background:"none",border:"none",color:T.textHint,cursor:"pointer",fontSize:14}} onClick={()=>setSpecificDates(ds=>ds.filter(x=>x!==d))}>✕</button>
                </div>
              ))}
            </div>}

            {/* Preview count */}
            {recurMode&&extraDates.length>0&&<div style={{marginTop:8,padding:"6px 10px",background:`${accentColor}12`,borderRadius:8,fontSize:12,color:accentColor,fontWeight:700}}>
              Will also create {extraDates.length} more meeting{extraDates.length!==1?"s":""} ✓
            </div>}
            {recurMode==="weekly"&&extraDates.length===0&&schoolData?.termEnd&&<div style={{marginTop:8,fontSize:12,color:T.textHint}}>No more occurrences before end of term.</div>}
            {recurMode==="weekly"&&!schoolData?.termEnd&&<div style={{marginTop:8,fontSize:12,color:"#f59e0b"}}>Set term dates in School Setup to use weekly recurrence.</div>}
          </div>}
        </div>}
      </div>

      {/* Footer */}
      <div style={{padding:"12px 20px",borderTop:`1px solid ${T.border}`,display:"flex",gap:8}}>
        {!isNew&&<button style={{...OutBtn(T),color:"#dc2626",borderColor:"#fca5a5",padding:"10px 14px"}} onClick={handleDelete}>Delete</button>}
        <button style={{flex:1,padding:"12px",background:saved?"#16a34a":canSave?"#4F86C6":"#94a3b8",color:"white",border:"none",borderRadius:12,fontWeight:800,fontSize:14,cursor:canSave?"pointer":"default",transition:"background 0.2s"}} onClick={handleSave}>
          {saved?"✓ Saved!"
            :!canSave?"Fill in title and times"
            :recurMode&&extraDates.length>0?`Add ${1+extraDates.length} meetings →`
            :"Add Meeting →"}
        </button>
      </div>
    </div>
  </div>;
}

// ── MEETINGS LIST VIEW ────────────────────────────────────────────────────────
function MeetingsListView({meetings,setMeetingModal,covers,setCoverModal,T,fs}){
  const today=todayISO();

  // Get start of next week (Monday)
  const getWeekBounds=()=>{
    const d=new Date();
    const dow=d.getDay()||7; // Mon=1...Sun=7
    const mon=new Date(d); mon.setDate(d.getDate()-(dow-1));
    const sun=new Date(mon); sun.setDate(mon.getDate()+6);
    const nextMon=new Date(mon); nextMon.setDate(mon.getDate()+7);
    const nextSun=new Date(nextMon); nextSun.setDate(nextMon.getDate()+6);
    return{
      thisWeekEnd:localISO(sun),
      nextWeekStart:localISO(nextMon),
      nextWeekEnd:localISO(nextSun),
    };
  };
  const{thisWeekEnd,nextWeekStart,nextWeekEnd}=getWeekBounds();

  const all=allUpcomingMeetings(meetings);
  const thisWeek=all.filter(m=>m.date<=thisWeekEnd);
  const nextWeek=all.filter(m=>m.date>=nextWeekStart&&m.date<=nextWeekEnd);
  const later=all.filter(m=>m.date>nextWeekEnd);

  const MeetingRow=({m})=>(
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"11px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:"3px solid #4F86C6",background:m.date===today?"#f0f7ff":T.surface}} onClick={()=>setMeetingModal({date:m.date,meeting:m})}>
      <div style={{flex:1}}>
        <div style={{fontWeight:700,fontSize:14,color:T.text}}>{m.title}</div>
        <div style={{fontSize:12,color:T.textSub,marginTop:2}}>📅 {formatDate(m.date)} · {m.startTime}–{m.endTime}</div>
        {m.location&&<div style={{fontSize:12,color:"#4F86C6",marginTop:1}}>📍 {m.location}</div>}
        {m.notes&&<div style={{fontSize:11,color:T.textSub,marginTop:2,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:240}}>{m.notes}</div>}
      </div>
      <div style={{color:T.textHint,fontSize:14,marginLeft:8,flexShrink:0}}>›</div>
    </div>
  );

  const Section=({label,items,color="#4F86C6"})=>items.length===0?null:<>
    <div style={{padding:"10px 16px 4px",fontSize:11,fontWeight:800,color,letterSpacing:0.5,textTransform:"uppercase",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <span>{label}</span>
      <span style={{fontSize:11,fontWeight:600,background:T.surface2,color:T.textHint,padding:"1px 8px",borderRadius:10,border:`1px solid ${T.border}`}}>{items.length}</span>
    </div>
    {items.map(m=><MeetingRow key={`${m.date}_${m.id}`} m={m}/>)}
  </>;

  return<div style={{paddingBottom:24}}>
    {/* New meeting button */}
    <div style={{margin:"12px 12px 4px"}}>
      <button style={{width:"100%",padding:"11px",background:"#eff6ff",border:"1.5px solid #93c5fd",borderRadius:12,cursor:"pointer",color:"#1d4ed8",fontWeight:800,fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",gap:8}} onClick={()=>setMeetingModal({date:today,meeting:null})}>
        <span style={{fontSize:16}}>👥</span> New Meeting
      </button>
    </div>

    {all.length===0
      ?<div style={{textAlign:"center",padding:"32px 24px 16px",color:T.textHint}}>
          <div style={{fontSize:40,marginBottom:12}}>👥</div>
          <div style={{fontWeight:700,color:T.textSub,marginBottom:6}}>No upcoming meetings</div>
          <div style={{fontSize:13}}>Tap "New Meeting" to add one.</div>
        </div>
      :<>
        <Section label="This Week" items={thisWeek} color="#1d4ed8"/>
        <Section label="Next Week" items={nextWeek} color="#4F86C6"/>
        <Section label="Later" items={later} color="#64748b"/>
      </>
    }

  </div>;
}

// ── COVER LIST VIEW ───────────────────────────────────────────────────────────
function CoverListView({covers,setCoverModal,T,fs}){
  const today=todayISO();
  const allC=allCovers(covers||{});
  const upcoming=allC.filter(c=>c.date>=today);
  const past=allC.filter(c=>c.date<today).reverse();

  return<div style={{paddingBottom:24}}>
    {/* Add cover button */}
    <div style={{margin:"12px 12px 4px"}}>
      <button style={{width:"100%",padding:"11px",background:"#fff7ed",border:"1.5px solid #fdba74",borderRadius:12,cursor:"pointer",color:"#c2410c",fontWeight:800,fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",gap:8}} onClick={()=>setCoverModal({date:today,period:null,cover:null})}>
        <span style={{fontSize:16}}>🔄</span> Add Cover Lesson
      </button>
    </div>

    {/* Summary */}
    {allC.length>0&&<div style={{margin:"0 12px 8px",padding:"8px 12px",background:T.surface2,borderRadius:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{fontSize:12,color:T.textSub}}>Total covers recorded</div>
      <div style={{fontWeight:800,fontSize:14,color:"#f97316"}}>{allC.length}</div>
    </div>}

    {allC.length===0
      ?<div style={{textAlign:"center",padding:"48px 24px",color:T.textHint}}>
          <div style={{fontSize:40,marginBottom:12}}>🔄</div>
          <div style={{fontWeight:700,color:T.textSub,marginBottom:6}}>No cover lessons yet</div>
          <div style={{fontSize:13}}>Tap "Add Cover Lesson" to record one.</div>
        </div>
      :<>
        {upcoming.length>0&&<>
          <div style={{padding:"10px 16px 4px",fontSize:11,fontWeight:800,color:"#f97316",letterSpacing:0.5,textTransform:"uppercase",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span>Upcoming</span>
            <span style={{fontSize:11,fontWeight:600,background:"#fff7ed",color:"#c2410c",padding:"1px 8px",borderRadius:10,border:"1px solid #fdba74"}}>{upcoming.length}</span>
          </div>
          {upcoming.map(c=>(
            <div key={`${c.date}_${c.id}`} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"11px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:"3px solid #f97316",background:c.date===today?"#fff7ed":T.surface}} onClick={()=>setCoverModal({date:c.date,period:null,cover:c})}>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14,color:T.text}}>🔄 {c.className||"Cover"}{c.subject?` — ${c.subject}`:""}</div>
                <div style={{fontSize:12,color:T.textSub,marginTop:2}}>📅 {formatDate(c.date)}{c.startTime?` · ${c.startTime}–${c.endTime}`:""}</div>
                {c.room&&<div style={{fontSize:11,color:"#f97316",marginTop:1}}>📍 {c.room}</div>}
                {c.notes&&<div style={{fontSize:11,color:T.textSub,marginTop:1,fontStyle:"italic"}}>{c.notes}</div>}
              </div>
              <div style={{color:T.textHint,fontSize:14,marginLeft:8}}>›</div>
            </div>
          ))}
        </>}
        {past.length>0&&<>
          <div style={{padding:"10px 16px 4px",fontSize:11,fontWeight:800,color:T.textHint,letterSpacing:0.5,textTransform:"uppercase",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span>Past</span>
            <span style={{fontSize:11,fontWeight:600,background:T.surface2,color:T.textHint,padding:"1px 8px",borderRadius:10,border:`1px solid ${T.border}`}}>{past.length}</span>
          </div>
          {past.map(c=>(
            <div key={`${c.date}_${c.id}`} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"11px 16px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",borderLeft:"3px solid #fdba74",opacity:0.8}} onClick={()=>setCoverModal({date:c.date,period:null,cover:c})}>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:13,color:T.text}}>{c.className||"Cover"}{c.subject?` — ${c.subject}`:""}</div>
                <div style={{fontSize:12,color:T.textSub,marginTop:2}}>📅 {formatDate(c.date)}{c.startTime?` · ${c.startTime}–${c.endTime}`:""}</div>
                {c.room&&<div style={{fontSize:11,color:"#fdba74",marginTop:1}}>📍 {c.room}</div>}
              </div>
              <div style={{color:T.textHint,fontSize:14,marginLeft:8}}>›</div>
            </div>
          ))}
        </>}
      </>
    }
  </div>;
}

// ── COVER MODAL ───────────────────────────────────────────────────────────────
function CoverModal({date,period,cover,covers,setCovers,T,fs,onClose}){
  const isNew=!cover;
  const[selectedDate,setSelectedDate]=useState(cover?.date||date);
  const[form,setForm]=useState({
    id:cover?.id||`cov_${Date.now()}`,
    className:cover?.className||"",
    subject:cover?.subject||"",
    room:cover?.room||"",
    startTime:cover?.startTime||period?.start||"",
    endTime:cover?.endTime||period?.end||"",
    periodLabel:cover?.periodLabel||period?.label||"",
    notes:cover?.notes||"",
  });
  const[saved,setSaved]=useState(false);
  const canSave=form.startTime&&form.endTime;

  const handleSave=()=>{
    if(!canSave)return;
    setCovers(prev=>{
      const next={...prev};
      if(!isNew&&selectedDate!==date){
        next[date]=(next[date]||[]).filter(c=>c.id!==form.id);
        if(next[date].length===0)delete next[date];
      }
      const list=[...(next[selectedDate]||[])];
      const formWithDate={...form,date:selectedDate};
      const idx=list.findIndex(c=>c.id===form.id);
      if(idx>=0)list[idx]=formWithDate; else list.push(formWithDate);
      next[selectedDate]=list;
      return next;
    });
    setSaved(true);
    setTimeout(onClose,800);
  };

  const handleDelete=()=>{
    setCovers(prev=>{
      const list=(prev[selectedDate]||[]).filter(c=>c.id!==form.id);
      const next={...prev};
      if(list.length===0)delete next[selectedDate]; else next[selectedDate]=list;
      return next;
    });
    onClose();
  };

  return<div style={{fontFamily:"'Nunito','Segoe UI',sans-serif",position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:800}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:T.surface,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"85vh",display:"flex",flexDirection:"column",boxShadow:"0 -4px 24px rgba(0,0,0,0.2)"}}>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`,borderTop:"4px solid #f97316",borderRadius:"16px 16px 0 0"}}>
        <div>
          <div style={{fontWeight:800,fontSize:16,color:T.text}}>🔄 {isNew?"Add Cover Lesson":"Edit Cover Lesson"}</div>
        </div>
        <button style={{background:T.surface2,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:14,color:T.text}} onClick={onClose}>✕</button>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"12px 20px 8px"}}>
        {/* Date */}
        <Lbl T={T}>Date</Lbl>
        <input style={Inp(T)} type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/>

        {/* Times */}
        <div style={{display:"flex",gap:12}}>
          <div style={{flex:1}}><Lbl T={T}>Start Time *</Lbl><input style={Inp(T)} type="time" value={form.startTime} onChange={e=>setForm(f=>({...f,startTime:e.target.value}))}/></div>
          <div style={{flex:1}}><Lbl T={T}>End Time *</Lbl><input style={Inp(T)} type="time" value={form.endTime} onChange={e=>setForm(f=>({...f,endTime:e.target.value}))}/></div>
        </div>

        {/* Period label */}
        <Lbl T={T}>Period / Slot</Lbl>
        <input style={Inp(T)} value={form.periodLabel} onChange={e=>setForm(f=>({...f,periodLabel:e.target.value}))} placeholder="e.g. Period 3, Period 5"/>

        {/* Class details */}
        <Lbl T={T}>Class Covered</Lbl>
        <input style={Inp(T)} value={form.className} onChange={e=>setForm(f=>({...f,className:e.target.value}))} placeholder="e.g. 10A, 9B"/>

        <Lbl T={T}>Subject</Lbl>
        <input style={Inp(T)} value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))} placeholder="e.g. Maths, English"/>

        <Lbl T={T}>Room</Lbl>
        <input style={Inp(T)} value={form.room} onChange={e=>setForm(f=>({...f,room:e.target.value}))} placeholder="e.g. B12, Science Lab"/>

        <Lbl T={T}>Notes</Lbl>
        <textarea style={{...Inp(T),minHeight:60,resize:"vertical"}} value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Work set, any incidents, teacher absent..."/>

        {!canSave&&<div style={{fontSize:12,color:"#f59e0b",marginTop:4}}>⚠ Please add a start and end time</div>}
      </div>

      {/* Footer */}
      <div style={{padding:"12px 20px",borderTop:`1px solid ${T.border}`,display:"flex",gap:8}}>
        {!isNew&&<button style={{...OutBtn(T),color:"#dc2626",borderColor:"#fca5a5",padding:"10px 14px"}} onClick={handleDelete}>Delete</button>}
        <button style={{flex:1,padding:"12px",background:saved?"#16a34a":canSave?"#f97316":"#94a3b8",color:"white",border:"none",borderRadius:12,fontWeight:800,fontSize:14,cursor:canSave?"pointer":"default",transition:"background 0.2s"}} onClick={handleSave}>
          {saved?"✓ Saved!":isNew?"Add Cover →":"Save Changes"}
        </button>
      </div>
    </div>
  </div>;
}

// ── WEEK VIEW ─────────────────────────────────────────────────────────────────
function WeekView({structure,timetable,notes,schoolData,T,fs,dayLabel,getClassColor,getSubjectColor,getRoomColor,onOpenLesson,openBreak,meetings,setMeetingModal,covers,setCoverModal,settings,weekOffset,setWeekOffset}){
  const today=todayISO();

  // Get Monday of current week + offset
  const getMonday=(offset)=>{
    const d=new Date();
    const dow=d.getDay(); // 0=Sun, 1=Mon...6=Sat
    // On Saturday or Sunday, treat as "next week" being the current week
    const daysToMon=dow===0?1:dow===6?2:-(dow-1);
    d.setDate(d.getDate()+daysToMon+(offset*7));
    d.setHours(12,0,0,0);
    return d;
  };
  const monday=getMonday(weekOffset);

  // Build array of Mon–Fri dates for this week
  const weekDates=Array.from({length:5},(_,i)=>{
    const d=new Date(monday);
    d.setDate(monday.getDate()+i);
    return localISO(d);
  });

  const weekStart=weekDates[0];
  const weekEnd=weekDates[4];

  // Week label
  const weekLabel=(()=>{
    const s=parseLocalDate(weekStart);
    const e=parseLocalDate(weekEnd);
    const sm=s.toLocaleDateString("en-GB",{day:"numeric",month:"short"});
    const em=e.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
    return`${sm} – ${em}`;
  })();

  // For each date, find its cycle day
  const cycleDayForDate=(iso)=>{
    if(!schoolData?.termStart)return null;
    const termStart=parseLocalDate(schoolData.termStart);
    const termEnd=parseLocalDate(schoolData.termEnd);
    if(iso<localISO(termStart)||iso>localISO(termEnd))return null;
    const holidayRanges=(schoolData.holidays||[]).map(h=>({s:parseLocalDate(h.start),e:parseLocalDate(h.end||h.start)}));
    const isHoliday=d=>{const dl=localISO(d);return holidayRanges.some(r=>dl>=localISO(r.s)&&dl<=localISO(r.e));};
    const d=parseLocalDate(iso);
    if(!d)return null;
    if(isHoliday(d))return null;
    const dow=d.getDay();
    if(dow===0||dow===6)return null;
    const dayInWeek=dow-1;
    const cycleLen=structure.cycleLength;
    if(cycleLen<=5)return dayInWeek+1;
    // count Mondays since termStart for 10-day
    let weekNum=0,lastMon=null;
    const cur=new Date(termStart);
    while(localISO(cur)<iso){
      if(cur.getDay()===1){if(lastMon===null)weekNum=0;else weekNum++;lastMon=localISO(cur);}
      cur.setDate(cur.getDate()+1);
    }
    return(weekNum%2)*5+dayInWeek+1;
  };

  const isInTerm=(iso)=>{
    if(!schoolData?.termStart||!schoolData?.termEnd)return true;
    const holidayRanges=(schoolData.holidays||[]).map(h=>({s:parseLocalDate(h.start),e:parseLocalDate(h.end||h.start)}));
    const isHoliday=d=>{const dl=localISO(d);return holidayRanges.some(r=>dl>=localISO(r.s)&&dl<=localISO(r.e));};
    const d=parseLocalDate(iso);
    if(!d)return false;
    if(isHoliday(d))return false;
    return iso>=schoolData.termStart&&iso<=schoolData.termEnd;
  };

  return<div style={{paddingBottom:24}}>
    {/* Week navigation */}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 16px 8px"}}>
      <button style={{background:T.surface2,border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 12px",cursor:"pointer",color:T.text,fontWeight:700,fontSize:14}} onClick={()=>setWeekOffset(w=>w-1)}>‹</button>
      <div style={{textAlign:"center"}}>
        <div style={{fontWeight:800,fontSize:14,color:T.text}}>{weekOffset===0?"This Week":weekOffset===1?"Next Week":weekOffset===-1?"Last Week":weekLabel}</div>
        <div style={{fontSize:11,color:T.textHint,marginTop:1}}>{weekLabel}</div>
      </div>
      <button style={{background:T.surface2,border:`1px solid ${T.border}`,borderRadius:8,padding:"6px 12px",cursor:"pointer",color:T.text,fontWeight:700,fontSize:14}} onClick={()=>setWeekOffset(w=>w+1)}>›</button>
    </div>
    {weekOffset!==0&&<div style={{textAlign:"center",marginBottom:4}}>
      <button style={{background:"none",border:"none",color:T.accent,fontWeight:700,fontSize:12,cursor:"pointer"}} onClick={()=>setWeekOffset(0)}>↩ Back to this week</button>
    </div>}

    {/* One section per day */}
    {weekDates.map(iso=>{
      const dow=parseLocalDate(iso)?.getDay();
      const dowName=parseLocalDate(iso)?.toLocaleDateString("en-GB",{weekday:"long"});
      const isToday=iso===today;
      const inTerm=isInTerm(iso);
      const cd=cycleDayForDate(iso);
      const dayMeetings=getMeetingsForDate(meetings||{},iso);
      const dayCovers=(covers||{})[iso]||[];
      const lessonCount=cd?structure.periods.filter(p=>p.type==="lesson"&&timetable[`d${cd}_${p.id}`]?.className).length:0;

      // Merge timeline
      const allItems=[];
      if(cd){
        const insertedIds=new Set();
        structure.periods.forEach((p,idx)=>{
          const before=dayMeetings.filter(m=>!insertedIds.has(m.id)&&timeToMins(m.startTime)<timeToMins(p.start));
          before.forEach(m=>{insertedIds.add(m.id);allItems.push({type:"meeting",m});});
          allItems.push({type:"period",p});
          if(idx===structure.periods.length-1){
            dayMeetings.filter(m=>!insertedIds.has(m.id)).forEach(m=>{insertedIds.add(m.id);allItems.push({type:"meeting",m});});
          }
        });
      } else {
        // Not a school day — just show meetings if any
        dayMeetings.forEach(m=>allItems.push({type:"meeting",m}));
      }

      return<div key={iso} style={{marginBottom:2}}>
        {/* Day header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 16px 4px",background:isToday?`${T.accent}10`:!inTerm?"#f8fafc":T.surface,borderTop:`2px solid ${isToday?T.accent:T.border}`,position:"sticky",top:0,zIndex:10}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{fontWeight:800,fontSize:14,color:isToday?T.accent:inTerm?T.text:T.textHint}}>{dowName}</div>
            {isToday&&<span style={{fontSize:10,fontWeight:800,background:T.accent,color:"white",padding:"1px 6px",borderRadius:8}}>Today</span>}
            {!inTerm&&<span style={{fontSize:10,color:T.textHint,fontWeight:600}}>{cd===null?"Out of term":""}</span>}
            {inTerm&&cd&&<span style={{fontSize:11,color:T.textHint,background:T.surface2,padding:"1px 6px",borderRadius:8,border:`1px solid ${T.border}`}}>{lessonCount} lesson{lessonCount!==1?"s":""}</span>}
            {dayMeetings.length>0&&<span style={{fontSize:11,color:"#4F86C6",background:"#eff6ff",padding:"1px 6px",borderRadius:8}}>👥 {dayMeetings.length}</span>}
            {dayCovers.length>0&&<span style={{fontSize:11,color:"#f97316",background:"#fff7ed",padding:"1px 6px",borderRadius:8}}>🔄 {dayCovers.length}</span>}
          </div>
          <div style={{fontSize:12,color:T.textHint}}>{formatDate(iso)}</div>
        </div>

        {/* Out of term / weekend */}
        {(!inTerm&&allItems.length===0)&&<div style={{padding:"8px 16px",background:T.surface2,borderBottom:`1px solid ${T.border}`}}>
          <div style={{fontSize:12,color:T.textHint,fontStyle:"italic"}}>{dow===0||dow===6?"Weekend":"Holiday / Out of term"}</div>
        </div>}

        {/* Timeline rows */}
        {allItems.map((item,i)=>{
          if(item.type==="meeting"){
            const m=item.m;
            return<div key={`m_${m.id}`} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 16px",background:"#f0f7ff",borderBottom:`1px solid ${T.border}`,borderLeft:"3px solid #4F86C6",cursor:"pointer"}} onClick={()=>setMeetingModal({date:iso,meeting:m})}>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:T.text}}>👥 {m.title||"Meeting"}</div>
                {m.location&&<div style={{fontSize:11,color:"#4F86C6",marginTop:1}}>📍 {m.location}</div>}
              </div>
              <div style={{fontSize:12,fontWeight:700,color:"#4F86C6",textAlign:"right"}}>
                <div>{m.startTime}</div>
                <div style={{color:T.textHint,fontSize:11}}>–{m.endTime}</div>
              </div>
            </div>;
          }
          const p=item.p;
          if(p.type==="break"){
            const bKey=breakNoteKey(cd,p);
            const bNote=notes[bKey]||null;
            const isLunch=p.label.toLowerCase().includes("lunch");
            const bType=bNote?.type?breakTypeInfo(bNote.type):null;
            return<div key={`b_${p.id}`} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 16px",background:isLunch?"#f0f4ff":T.surface2,borderLeft:`3px solid ${bType?bType.color:isLunch?"#4F86C6":"#94a3b8"}`,borderBottom:`1px solid ${T.border}`,cursor:"pointer",minHeight:28}} onClick={()=>openBreak(bKey,p,cd,iso)}>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{fontSize:11}}>{isLunch?"🍽":"☕"}</span>
                <div style={{fontSize:11,fontWeight:600,color:bType?bType.color:T.textHint}}>{p.label}</div>
                {bNote?.note&&<div style={{fontSize:11,color:T.textSub,fontStyle:"italic"}}>· {bNote.note}</div>}
              </div>
              <div style={{fontSize:11,color:T.textHint}}>{p.start}–{p.end}</div>
            </div>;
          }
          // Lesson
          const key=`d${cd}_${p.id}`;
          const lesson=timetable[key]||null;
          const note=notes[`${key}_${iso}`]||notes[key]||{};
          const classColor=getClassColor(lesson);
          const subjectColor=getSubjectColor(lesson);
          const roomColor=getRoomColor(lesson);
          const now=timeToMins(nowStr());
          const isNow=isToday&&timeToMins(p.start)<=now&&now<timeToMins(p.end);
          const isPast=isToday&&now>=timeToMins(p.end);
          return<div key={`p_${p.id}`} style={{display:"flex",justifyContent:"space-between",padding:"10px 16px",borderBottom:`1px solid ${T.border}`,borderLeft:`4px solid ${lesson?classColor:T.border}`,background:isNow?`${classColor}12`:lesson?`${classColor}06`:"transparent",opacity:isPast?0.65:1,cursor:lesson?"pointer":"default"}} onClick={()=>lesson&&onOpenLesson(key,p,lesson)}>
            <div style={{flex:1}}>
              <div style={{fontWeight:700,fontSize:14,color:lesson?classColor:T.textHint}}>{lesson?.className||<span style={{fontStyle:"italic",fontWeight:400,fontSize:12,color:T.textHint}}>Free</span>}</div>
              {lesson?.subject&&<div style={{fontSize:12,color:subjectColor,fontWeight:600,marginTop:1}}>{lesson.subject}</div>}
              {lesson?.room&&<div style={{fontSize:11,color:roomColor,marginTop:1}}>📍 {lesson.room}</div>}
              {note?.objective&&<div style={{fontSize:11,color:T.textSub,marginTop:2,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:200}}>🎯 {note.objective}</div>}
            </div>
            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:3,minWidth:55}}>
              <div style={{fontSize:11,color:T.textSub,fontWeight:600}}>{p.start}</div>
              <div style={{fontSize:10,color:T.textHint}}>–{p.end}</div>
              {lesson&&<TrafficDot status={planStatus(note)} size={8}/>}
              {isNow&&<div style={{width:6,height:6,borderRadius:"50%",background:"#22c55e"}}/>}
            </div>
          </div>;
        })}

        {/* Add meeting shortcut */}
        {inTerm&&<div style={{padding:"6px 16px",borderBottom:`1px solid ${T.border}`}}>
          <button style={{background:"none",border:"none",color:T.textHint,fontSize:11,cursor:"pointer",padding:0}} onClick={()=>setMeetingModal({date:iso,meeting:null})}>+ Add meeting</button>
        </div>}
      </div>;
    })}
  </div>;
}

// ── ONBOARDING CHECKLIST ──────────────────────────────────────────────────────
function OnboardingChecklist({T,fs,schoolData,timetable,notes,meetings,classes,onGoToSchool,onGoToTimetable,onGoToPlanning,onGoToMeetings,onDismiss}){
  const[expanded,setExpanded]=useState(true);

  // Compute completion for each step from real app data
  const step1Done=!!(schoolData?.saved&&schoolData?.termStart&&schoolData?.termEnd);
  const step2Done=classes&&classes.length>0;
  const step3Done=step2Done&&Object.values(notes).some(n=>n?.objective&&n.objective.trim());
  const step4Done=meetings&&Object.values(meetings).some(list=>list&&list.length>0);

  const steps=[
    {
      id:1,done:step1Done,
      icon:"🏫",
      title:"Set up your school",
      desc:"Add your timetable structure, term dates and cycle length.",
      action:"Set Up School →",
      onAction:onGoToSchool,
    },
    {
      id:2,done:step2Done,
      icon:"👩‍🏫",
      title:"Add your classes",
      desc:"Fill in your timetable with your classes, subjects and rooms.",
      action:"Go to Timetable →",
      onAction:onGoToTimetable,
    },
    {
      id:3,done:step3Done,
      icon:"📝",
      title:"Plan your first lesson",
      desc:"Open a class and add an objective to your first lesson.",
      action:"Go to Planning →",
      onAction:onGoToPlanning,
    },
    {
      id:4,done:step4Done,
      icon:"👥",
      title:"Add a meeting",
      desc:"Log an upcoming meeting — staff briefing, department meeting, anything.",
      action:"Go to Meetings →",
      onAction:onGoToMeetings,
    },
  ];

  const doneCount=steps.filter(s=>s.done).length;
  const allDone=doneCount===steps.length;
  const pct=Math.round((doneCount/steps.length)*100);

  if(!expanded){
    return<div style={{margin:"8px 12px 0",background:T.surface2,borderRadius:12,border:`1px solid ${T.border}`,padding:"10px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer"}} onClick={()=>setExpanded(true)}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:16}}>📋</span>
        <div style={{fontWeight:700,fontSize:13,color:T.text}}>Getting Started</div>
        <div style={{fontSize:12,color:T.textHint}}>{doneCount}/{steps.length} complete</div>
      </div>
      <div style={{fontSize:12,color:T.accent,fontWeight:700}}>Show ▼</div>
    </div>;
  }

  return<div style={{margin:"8px 12px 0",background:T.surface,borderRadius:16,border:`2px solid ${allDone?"#bbf7d0":T.accent}`,overflow:"hidden",boxShadow:"0 2px 12px rgba(0,0,0,0.08)"}}>

    {/* Header */}
    <div style={{background:allDone?"#f0fdf4":`${T.accent}12`,padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div>
        <div style={{fontWeight:800,fontSize:15,color:allDone?"#16a34a":T.accent}}>
          {allDone?"🎉 You're all set!":"📋 Getting Started"}
        </div>
        <div style={{fontSize:12,color:T.textSub,marginTop:2}}>
          {allDone?"TeacherPA is ready to use — enjoy!":doneCount+" of "+steps.length+" steps complete"}
        </div>
      </div>
      <button style={{background:"none",border:"none",cursor:"pointer",color:T.textHint,fontSize:13,fontWeight:600,padding:"4px 8px"}} onClick={()=>setExpanded(false)}>Hide ▲</button>
    </div>

    {/* Progress bar */}
    <div style={{height:4,background:T.surface2}}>
      <div style={{height:"100%",width:pct+"%",background:allDone?"#16a34a":T.accent,transition:"width 0.4s ease",borderRadius:"0 2px 2px 0"}}/>
    </div>

    {/* Steps */}
    <div style={{padding:"8px 0"}}>
      {steps.map((step,i)=>(
        <div key={step.id} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"10px 16px",borderBottom:i<steps.length-1?`1px solid ${T.border}`:"none",opacity:step.done?0.65:1}}>
          {/* Tick / number */}
          <div style={{width:28,height:28,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:step.done?"#16a34a":`${T.accent}15`,border:`2px solid ${step.done?"#16a34a":T.accent}`,marginTop:1}}>
            {step.done
              ?<span style={{color:"white",fontSize:14,fontWeight:800}}>✓</span>
              :<span style={{fontSize:13,fontWeight:800,color:T.accent}}>{step.id}</span>
            }
          </div>
          {/* Content */}
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:14}}>{step.icon}</span>
              <div style={{fontWeight:700,fontSize:14,color:step.done?T.textSub:T.text,textDecoration:step.done?"line-through":"none"}}>{step.title}</div>
            </div>
            {!step.done&&<div style={{fontSize:12,color:T.textSub,marginTop:2,lineHeight:1.4}}>{step.desc}</div>}
          </div>
          {/* Action button */}
          {!step.done&&<button style={{flexShrink:0,padding:"6px 10px",background:T.accent,color:"white",border:"none",borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}} onClick={step.onAction}>
            {step.action}
          </button>}
        </div>
      ))}
    </div>

    {/* Footer */}
    <div style={{padding:"10px 16px",borderTop:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",background:T.surface2}}>
      <div style={{fontSize:11,color:T.textHint}}>You can revisit this from Settings</div>
      <button style={{padding:"6px 14px",background:allDone?"#16a34a":T.surface,border:`1px solid ${allDone?"#16a34a":T.border}`,borderRadius:8,color:allDone?"white":T.textSub,fontWeight:700,fontSize:12,cursor:"pointer"}} onClick={onDismiss}>
        {allDone?"Let's go! 🚀":"Dismiss"}
      </button>
    </div>
  </div>;
}

// ── SCHEME OF WORK OVERVIEW PAGE ──────────────────────────────────────────────
function SchemePage({classInfo,structure,timetable,notes,schoolData,T,fs,getClassColor,getSubjectColor,dayLabel,push,pop,units,setUnits,customTemplates}){
  const cc=getClassColor({className:classInfo.className});
  const labelColor=intensify(cc);
  const classUnits=units.filter(u=>u.className===classInfo.className)
    .sort((a,b)=>(a.dateStart||"").localeCompare(b.dateStart||""));

  // Get all lesson occurrences for this class in chronological order
  const allOccs=React.useMemo(()=>{
    if(!schoolData?.termStart)return[];
    const occs=[];
    classInfo.slots.forEach(({key,dayNum,period})=>{
      const dates=getDateForCycleDay(schoolData.termStart,schoolData.termEnd,structure.cycleLength,dayNum,schoolData.holidays||[]);
      dates.forEach(date=>occs.push({key,date,period,dayNum}));
    });
    return occs.sort((a,b)=>a.date.localeCompare(b.date)||timeToMins(a.period.start)-timeToMins(b.period.start));
  },[classInfo,schoolData,structure]);

  const totalLessons=allOccs.length;
  const plannedLessons=allOccs.filter(({key,date})=>{
    const n=notes[`${key}_${date}`]||notes[key]||{};
    return planStatus(n)==="green";
  }).length;
  const coveragePct=Math.round((plannedLessons/Math.max(totalLessons,1))*100);

  // Find which unit each occurrence belongs to
  const unitForSlot=(key)=>classUnits.find(u=>u.lessonKeys?.includes(key));
  const unassignedOccs=allOccs.filter(({key})=>!unitForSlot(key));

  // Build timeline blocks: unit blocks in date order, then unassigned
  const blocks=[];
  classUnits.forEach(unit=>{
    const occs=allOccs.filter(({key})=>unit.lessonKeys?.includes(key));
    if(occs.length)blocks.push({type:"unit",unit,occs});
  });
  if(unassignedOccs.length)blocks.push({type:"unassigned",occs:unassignedOccs});
  // Sort by first lesson date
  blocks.sort((a,b)=>(a.occs[0]?.date||"").localeCompare(b.occs[0]?.date||""));

  const[expandedBlock,setExpandedBlock]=useState(null);
  const[sowDescs,setSowDescs]=useState(()=>loadSowDescriptions());
  const[editingDesc,setEditingDesc]=useState(false);
  const[descDraft,setDescDraft]=useState("");
  const sowDesc=sowDescs[classInfo.className]||"";
  const saveDesc=(val)=>{
    const updated={...sowDescs,[classInfo.className]:val};
    setSowDescs(updated);
    saveSowDescriptions(updated);
  };

  return<div style={{flex:1,display:"flex",flexDirection:"column"}}>

    {/* Header */}
    <div style={{background:T.primary,color:"white",padding:"14px 16px"}}>
      <button style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:8,color:"white",padding:"6px 12px",cursor:"pointer",fontSize:14,fontWeight:700,marginBottom:10}} onClick={pop}>← Back</button>
      <div style={{fontSize:20,fontWeight:800}}>📋 Scheme of Work</div>
      <div style={{fontSize:14,opacity:0.85,marginTop:2}}>{classInfo.className} · {classInfo.subject}</div>
      {specBadge(classInfo)&&<div style={{fontSize:11,marginTop:4,background:"rgba(255,255,255,0.15)",padding:"2px 10px",borderRadius:8,display:"inline-block"}}>
        {specBadge(classInfo)}{classInfo.specName?` · ${classInfo.specName}`:""}
      </div>}
    </div>

    {/* Summary bar */}
    <div style={{background:T.surface,borderBottom:`1px solid ${T.border}`,padding:"10px 16px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
        <div style={{fontSize:12,color:T.textSub}}>
          {schoolData?.termStart&&schoolData?.termEnd&&`${formatDate(schoolData.termStart)} → ${formatDate(schoolData.termEnd)}`}
        </div>
        <div style={{fontSize:12,fontWeight:700,color:cc}}>{coveragePct}% planned</div>
      </div>
      <div style={{height:5,background:T.border,borderRadius:3,overflow:"hidden"}}>
        <div style={{height:"100%",background:cc,borderRadius:3,width:`${coveragePct}%`,transition:"width 0.3s"}}/>
      </div>
      <div style={{display:"flex",gap:16,marginTop:6}}>
        {[
          {l:"Total lessons",v:totalLessons},
          {l:"Units",v:classUnits.length},
          {l:"Planned",v:plannedLessons},
          {l:"Unassigned",v:unassignedOccs.length},
        ].map((s,i)=>(
          <div key={i} style={{textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:800,color:T.text}}>{s.v}</div>
            <div style={{fontSize:10,color:T.textHint}}>{s.l}</div>
          </div>
        ))}
      </div>
    </div>

    <div style={{flex:1,overflowY:"auto",paddingBottom:24}}>
      {/* Scheme description */}
      <div style={{margin:"12px 12px 4px",background:T.surface,borderRadius:12,border:`1px solid ${T.border}`,overflow:"hidden"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",borderBottom:editingDesc?`1px solid ${T.border}`:"none"}}>
          <div style={{fontSize:12,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5}}>Scheme Overview</div>
          {!editingDesc&&<button style={{background:"none",border:"none",fontSize:12,color:T.accent,fontWeight:700,cursor:"pointer"}} onClick={()=>{setDescDraft(sowDesc);setEditingDesc(true);}}>
            {sowDesc?"✏️ Edit":"+ Add description"}
          </button>}
        </div>
        {editingDesc
          ?<div style={{padding:"10px 14px"}}>
            <textarea
              style={{...Inp(T),minHeight:80,resize:"vertical",marginBottom:8}}
              value={descDraft}
              onChange={e=>setDescDraft(e.target.value)}
              placeholder="Describe the aims, context and approach of this scheme of work..."
              autoFocus
            />
            <div style={{display:"flex",gap:8}}>
              <button style={{...Btn(cc),flex:2,padding:"8px"}} onClick={()=>{saveDesc(descDraft);setEditingDesc(false);}}>Save</button>
              <button style={{...OutBtn(T),flex:1,justifyContent:"center",padding:"8px"}} onClick={()=>setEditingDesc(false)}>Cancel</button>
              {sowDesc&&<button style={{...OutBtn(T),flex:1,justifyContent:"center",padding:"8px",color:"#dc2626",borderColor:"#fca5a5"}} onClick={()=>{saveDesc("");setEditingDesc(false);}}>Clear</button>}
            </div>
          </div>
          :<div style={{padding:sowDesc?"8px 14px 12px":"0"}}>
            {sowDesc
              ?<div style={{fontSize:13,color:T.text,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{sowDesc}</div>
              :<div style={{padding:"6px 14px 12px",fontSize:12,color:T.textHint,fontStyle:"italic"}}>No overview yet — tap "+ Add description" to add one.</div>
            }
          </div>
        }
      </div>

      {/* Add unit button */}
      <div style={{margin:"4px 12px 4px"}}>
        <button style={{width:"100%",padding:"10px",background:`${cc}10`,border:`1.5px dashed ${cc}`,borderRadius:10,cursor:"pointer",color:cc,fontWeight:800,fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",gap:6}} onClick={()=>push({name:"unitEditor",unit:null,classInfo})}>
          + Add New Unit
        </button>
      </div>

      {blocks.length===0&&<div style={{textAlign:"center",padding:"40px 24px",color:T.textHint}}>
        <div style={{fontSize:36,marginBottom:12}}>📋</div>
        <div style={{fontWeight:700,color:T.textSub,marginBottom:6}}>No units yet</div>
        <div style={{fontSize:13}}>Add a unit above to start building your scheme of work.</div>
      </div>}

      {/* Timeline blocks */}
      {blocks.map((block,bi)=>{
        const isExpanded=expandedBlock===bi;
        if(block.type==="unit"){
          const unit=block.unit;
          const occs=block.occs;
          const uGreen=occs.filter(({key,date})=>planStatus(notes[`${key}_${date}`]||notes[key]||{})==="green").length;
          const uAmber=occs.filter(({key,date})=>planStatus(notes[`${key}_${date}`]||notes[key]||{})==="amber").length;
          const uTotal=occs.length;
          const uPct=Math.round((uGreen/Math.max(uTotal,1))*100);
          const statusInfo=UNIT_STATUS.find(s=>s.id===unit.status)||UNIT_STATUS[0];
          const firstDate=occs[0]?.date;
          const lastDate=occs[occs.length-1]?.date;

          return<div key={unit.id} style={{margin:"0 12px 8px",background:T.surface,borderRadius:12,border:`1px solid ${T.border}`,overflow:"hidden"}}>
            {/* Unit header — always visible */}
            <div style={{borderLeft:`5px solid ${unit.color||cc}`,padding:"12px 14px",cursor:"pointer"}} onClick={()=>setExpandedBlock(isExpanded?null:bi)}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2}}>
                    {unit.subdivisionType&&<span style={{fontSize:10,fontWeight:800,color:unit.color||cc,background:`${unit.color||cc}15`,padding:"1px 7px",borderRadius:8}}>{unit.subdivisionType}</span>}
                    <div style={{fontWeight:800,fontSize:15,color:T.text}}>{unit.title}</div>
                  </div>
                  <div style={{fontSize:11,color:T.textSub}}>
                    {firstDate&&`${formatDate(firstDate)} → ${lastDate?formatDate(lastDate):""}`}
                    {` · ${uTotal} lesson${uTotal!==1?"s":""}`}
                  </div>
                  {unit.outcomes&&<div style={{fontSize:12,color:T.textSub,marginTop:4,fontStyle:"italic"}}>{unit.outcomes}</div>}
                </div>
                <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,marginLeft:8}}>
                  <div style={{fontSize:10,fontWeight:800,padding:"2px 8px",borderRadius:10,background:`${statusInfo.color}20`,color:statusInfo.color}}>{statusInfo.label}</div>
                  <div style={{fontSize:11,fontWeight:700,color:cc}}>{uPct}%</div>
                  <div style={{fontSize:12,color:T.textHint}}>{isExpanded?"▲":"▼"}</div>
                </div>
              </div>
              {/* Mini progress bar */}
              <div style={{marginTop:8,height:4,background:T.border,borderRadius:2,overflow:"hidden"}}>
                <div style={{height:"100%",background:unit.color||cc,borderRadius:2,width:`${uPct}%`}}/>
              </div>
              {/* Traffic light dots row */}
              <div style={{display:"flex",gap:3,marginTop:6,flexWrap:"wrap"}}>
                {occs.map(({key,date},i)=>{
                  const n=notes[`${key}_${date}`]||notes[key]||{};
                  return<TrafficDot key={i} status={planStatus(n)} size={8}/>;
                })}
              </div>
            </div>

            {/* Expandable detail */}
            {isExpanded&&<div style={{borderTop:`1px solid ${T.border}`}}>
              {/* Quick detail cards */}
              {(unit.keyVocab||unit.assessmentType||unit.resources||unit.curriculumLinks)&&
                <div style={{padding:"10px 14px",background:T.surface2,display:"flex",flexWrap:"wrap",gap:8}}>
                  {unit.keyVocab&&<div style={{flex:1,minWidth:140,background:T.surface,borderRadius:8,padding:"8px 10px",border:`1px solid ${T.border}`}}>
                    <div style={{fontSize:10,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:3}}>Key Vocabulary</div>
                    <div style={{fontSize:12,color:T.text}}>{unit.keyVocab}</div>
                  </div>}
                  {unit.assessmentType&&<div style={{flex:1,minWidth:140,background:T.surface,borderRadius:8,padding:"8px 10px",border:`1px solid ${T.border}`}}>
                    <div style={{fontSize:10,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:3}}>Assessment</div>
                    <div style={{fontSize:12,color:T.text}}>{unit.assessmentType}{unit.assessmentDate&&` · ${formatDate(unit.assessmentDate)}`}</div>
                  </div>}
                  {unit.resources&&<div style={{flex:1,minWidth:140,background:T.surface,borderRadius:8,padding:"8px 10px",border:`1px solid ${T.border}`}}>
                    <div style={{fontSize:10,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:3}}>Resources</div>
                    <div style={{fontSize:12,color:T.text}}>{unit.resources}</div>
                  </div>}
                  {unit.curriculumLinks&&<div style={{flex:1,minWidth:140,background:T.surface,borderRadius:8,padding:"8px 10px",border:`1px solid ${T.border}`}}>
                    <div style={{fontSize:10,fontWeight:800,color:T.textHint,textTransform:"uppercase",letterSpacing:0.5,marginBottom:3}}>Curriculum Links</div>
                    <div style={{fontSize:12,color:T.text}}>{unit.curriculumLinks}</div>
                  </div>}
                </div>
              }

              {/* Lesson list within unit */}
              <div style={{padding:"4px 0"}}>
                {occs.map(({key,date,period},i)=>{
                  const n=notes[`${key}_${date}`]||notes[key]||{};
                  const status=planStatus(n);
                  const isToday=date===todayISO();
                  return<div key={`${key}_${date}`} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"9px 14px",borderBottom:`1px solid ${T.border}`,cursor:"pointer",background:isToday?`${cc}08`:"transparent"}} onClick={()=>push({name:"plan",lessonKey:key,period,lesson:timetable[key]||{className:classInfo.className,subject:classInfo.subject,room:classInfo.room}})}>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,flexShrink:0,width:24,paddingTop:2}}>
                      <span style={{fontSize:10,fontWeight:700,color:T.textHint}}>{i+1}</span>
                      <TrafficDot status={status} size={8}/>
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <div style={{fontSize:12,fontWeight:700,color:T.textSub}}>{formatDate(date)}</div>
                        <div style={{fontSize:11,color:T.textHint}}>{period.start}–{period.end}</div>
                        {isToday&&<span style={{fontSize:9,fontWeight:800,background:cc,color:"white",padding:"1px 5px",borderRadius:6}}>Today</span>}
                      </div>
                      {n.objective
                        ?<div style={{fontSize:13,color:T.text,marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{n.objective}</div>
                        :<div style={{fontSize:12,color:T.textHint,marginTop:2,fontStyle:"italic"}}>Not yet planned — tap to plan</div>
                      }
                    </div>
                    <div style={{color:T.textHint,fontSize:14,flexShrink:0}}>›</div>
                  </div>;
                })}
              </div>

              {/* Edit/delete unit actions */}
              <div style={{display:"flex",gap:8,padding:"10px 14px",borderTop:`1px solid ${T.border}`}}>
                <button style={{...OutBtn(T),flex:1,justifyContent:"center"}} onClick={()=>push({name:"unitEditor",unit,classInfo})}>✏️ Edit Unit</button>
                <button style={{...OutBtn(T),flex:1,justifyContent:"center",color:"#dc2626",borderColor:"#fca5a5"}} onClick={()=>{if(window.confirm(`Delete "${unit.title}"?`)){setUnits(p=>p.filter(u=>u.id!==unit.id));}}}>🗑 Delete</button>
              </div>
            </div>}
          </div>;
        }

        // Unassigned block
        const occs=block.occs;
        return<div key="unassigned" style={{margin:"0 12px 8px",background:T.surface,borderRadius:12,border:`1.5px dashed ${T.border}`,overflow:"hidden"}}>
          <div style={{padding:"12px 14px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center"}} onClick={()=>setExpandedBlock(isExpanded?null:bi)}>
            <div>
              <div style={{fontWeight:700,fontSize:14,color:T.textHint}}>📌 Unassigned Lessons</div>
              <div style={{fontSize:11,color:T.textHint,marginTop:2}}>{occs.length} lesson{occs.length!==1?"s":""} not yet in a unit</div>
            </div>
            <div style={{fontSize:12,color:T.textHint}}>{isExpanded?"▲":"▼"}</div>
          </div>
          {isExpanded&&<div style={{borderTop:`1px solid ${T.border}`}}>
            {occs.map(({key,date,period},i)=>{
              const n=notes[`${key}_${date}`]||notes[key]||{};
              return<div key={`${key}_${date}`} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:`1px solid ${T.border}`,cursor:"pointer"}} onClick={()=>push({name:"plan",lessonKey:key,period,lesson:timetable[key]||{className:classInfo.className,subject:classInfo.subject,room:classInfo.room}})}>
                <TrafficDot status={planStatus(n)} size={8}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:12,fontWeight:700,color:T.textSub}}>{formatDate(date)} · {period.start}–{period.end}</div>
                  {n.objective?<div style={{fontSize:12,color:T.text,marginTop:1}}>{n.objective}</div>:<div style={{fontSize:12,color:T.textHint,fontStyle:"italic"}}>Not planned</div>}
                </div>
                <div style={{color:T.textHint}}>›</div>
              </div>;
            })}
          </div>}
        </div>;
      })}
    </div>
  </div>;
}
