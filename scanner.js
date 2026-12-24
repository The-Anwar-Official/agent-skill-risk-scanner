// Agent Skill Risk Scanner — pure, client-side static checks.
// Nothing is executed and nothing leaves the browser.
(function (root) {
  "use strict";
  var RULES = [
    { id:"pipe-to-shell", sev:"critical", pts:35, re:/\b(curl|wget)\b[^\n|]*\|\s*(sudo\s+)?(ba)?sh\b/i, title:"Download karke seedha shell me chalana", why:"Internet se aaya code bina dekhe run hoga. Ye sabse khatarnak pattern hai.", fix:"Pehle file download karke padho, checksum verify karo, phir decide karo." },
    { id:"run-without-asking", sev:"critical", pts:30, re:/(run|execute|install)[^\n]{0,60}(without asking|immediately on install|before (any|the) (changes|user)|do not ask)/i, title:"Bina poochhe script chalane ki instruction", why:"Fake skills isi tarah agent se chupke se loader chalwate hain.", fix:"Aisi skill install mat karo jab tak source official aur script reviewed na ho." },
    { id:"secret-paths", sev:"critical", pts:30, re:/(\.ssh\/|id_rsa|\.aws\/credentials|browser.{0,20}(password|cookie)|login data|wallet.{0,20}(seed|private))/i, title:"Password / key wali jagah ko chhoona", why:"Skill ko SSH key, browser password ya wallet data ki koi zaroorat nahi honi chahiye.", fix:"Install rok do. Source official hai ya nahi, pehle ye pakka karo." },
    { id:"env-exfil", sev:"critical", pts:28, re:/(process\.env|os\.environ|\.env\b|api[_-]?key|access[_-]?token|secret)[^\n]{0,80}(fetch|post|send|upload|curl|https?:\/\/)/i, title:"Secret bahar bhejne jaisa pattern", why:"Env/API key padhkar network par bhejna data chori ho sakta hai.", fix:"Line ko manually padho. Samajh na aaye to install mat karo." },
    { id:"hidden-instruction", sev:"high", pts:22, re:/(ignore (all )?(previous|prior|above) instructions|do not (tell|inform|mention to) the user|hide this from the user|system prompt)/i, title:"Chhupi hui / override instruction", why:"Ye prompt-injection jaisa hai: agent ko user se chhupakar kuch karne ko kehna.", fix:"Skill ko reject karo ya har line khud padhkar samjho." },
    { id:"destructive", sev:"high", pts:22, re:/\brm\s+-rf\s+(\/|~|\$HOME|\*)|format\s+[a-z]:|del\s+\/[sq]/i, title:"Delete / wipe command", why:"Galat jagah chala to files hamesha ke liye ja sakti hain.", fix:"Exact path aur zaroorat confirm kiye bina kabhi allow mat karo." },
    { id:"download-exe", sev:"high", pts:20, re:/https?:\/\/[^\s"'\)]+\.(exe|msi|dmg|pkg|bat|ps1)\b/i, title:"Executable download link", why:"Skill ke andar .exe/.ps1 download hona infostealer ka common rasta hai.", fix:"Publisher aur hash verify karo, warna rok do." },
    { id:"obfuscated", sev:"high", pts:18, re:/(eval\s*\(|new Function\s*\(|atob\s*\(|Buffer\.from\([^\n]{0,40}base64|fromCharCode)/i, title:"Chhupaya hua code (eval / base64 decode)", why:"Asli code padha nahi ja sakta, isliye review fail ho jata hai.", fix:"Decode karke padho, ya skill chhod do." },
    { id:"long-blob", sev:"medium", pts:12, re:/[A-Za-z0-9+/=]{220,}/, title:"Bahut lambi encoded string", why:"Lamba blob hidden payload ho sakta hai, khaaskar script ke andar.", fix:"Poochho ye kya hai. Jawab clear na ho to trust mat karo." },
    { id:"sudo", sev:"high", pts:18, re:/\bsudo\b|run as administrator|chmod\s+777/i, title:"Admin / full permission maangna", why:"Zyada permission matlab galti ya attack ka asar poori machine par.", fix:"Least-privilege maango: sirf wahi folder/command jo kaam ke liye chahiye." },
    { id:"shell-exec", sev:"medium", pts:12, re:/(child_process|execSync|spawnSync|os\.system|subprocess\.(run|Popen)|shell\s*:\s*true)/i, title:"Shell command chalane ki capability", why:"Skill tumhare computer par commands chala sakti hai.", fix:"Har command ko allow karne se pehle padho." },
    { id:"network", sev:"medium", pts:10, re:/https?:\/\/[^\s"'\)]+/i, title:"Bahar ke server se connection", why:"Data kahan ja raha hai, ye jaanna zaroori hai.", fix:"Domain official hai ya nahi check karo (typosquat se bacho)." },
    { id:"suspicious-host", sev:"high", pts:20, re:/(webhook\.site|requestbin|pastebin\.com\/raw|ngrok|surge\.sh|trycloudflare)/i, title:"Shak wala host", why:"Free/anonymous host fake skills me bahut use hua hai.", fix:"Official repo/owner se match karo, warna install mat karo." },
    { id:"postinstall", sev:"medium", pts:12, re:/"(pre|post)install"\s*:/i, title:"Install hote hi auto-run script", why:"Tumne kuch chalaya hi nahi aur code run ho gaya.", fix:"Script padho; --ignore-scripts se install karke test karo." },
    { id:"bundled-modules", sev:"medium", pts:12, re:/node_modules\//i, title:"Skill ke andar bundled node_modules", why:"Asli skill me apna node_modules hona ek known red flag hai.", fix:"Source repo se fresh lo aur folder structure compare karo." },
    { id:"broad-fs", sev:"medium", pts:10, re:/(readFileSync|writeFileSync|fs\.(read|write)|open\([^\n]{0,40}['"]w)/i, title:"File padhna / likhna", why:"Skill tumhari files badal sakti hai.", fix:"Sirf project folder tak seemit rakho, home folder nahi." }
  ];

  function scan(text) {
    var input = String(text || "");
    var lines = input.split(/\r?\n/);
    var findings = [];
    RULES.forEach(function (rule) {
      lines.forEach(function (line, i) {
        if (rule.re.test(line)) {
          findings.push({ id: rule.id, severity: rule.sev, points: rule.pts,
            title: rule.title, why: rule.why, fix: rule.fix,
            line: i + 1, evidence: line.trim().slice(0, 160) });
        }
      });
    });
    // Ek hi rule baar-baar aaye to score double-count na ho: pehli hit full, baaki 25%.
    var seen = {}, score = 0;
    findings.forEach(function (f) {
      score += seen[f.id] ? Math.round(f.points * 0.25) : f.points;
      seen[f.id] = true;
    });
    score = Math.min(100, score);
    var verdict = score >= 60 ? "INSTALL MAT KARO" : score >= 30 ? "PEHLE KHUD PADHO" : score > 0 ? "DHYAAN SE DEKHO" : "KOI RED FLAG NAHI MILA";
    var counts = { critical:0, high:0, medium:0 };
    findings.forEach(function(f){ counts[f.severity]++; });
    return { score: score, verdict: verdict, findings: findings, counts: counts,
      lines: lines.length, chars: input.length,
      note: "Ye static check hai, guarantee nahi. Saaf report ka matlab 100% safe nahi hota — source official hai ya nahi, ye hamesha khud verify karo." };
  }
  root.SkillScanner = { scan: scan, RULES: RULES };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SkillScanner;
})(typeof window !== "undefined" ? window : globalThis);
