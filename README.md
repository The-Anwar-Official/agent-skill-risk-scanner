# Agent Skill Risk Scanner

AI agent skill ya MCP config install karne se **pehle** risk check karo.
Paste karo, plain-language report pao — line number aur saboot ke saath.

**100% browser me chalta hai. Kuch upload nahi hota. Koi account, server ya paisa nahi.**

## Kyun banaya

Third-party AI agent skills naye browser extensions jaise hain — aur koi check nahi
karta ki woh asal me kya kar sakti hain. December 2026 me fake skills ke bade
campaigns saamne aaye jinhone coding agents se chupke se script chalwakar
password-stealing malware install karwaya. Ye tool install se pehle ke 30 second
ke check ke liye hai.

## Kya check karta hai

- Download karke seedha shell me chalana (`curl ... | sh`)
- Bina poochhe / install hote hi script chalane ki instruction
- SSH key, browser password, wallet, `.env` / API key ko chhoona ya bahar bhejna
- Chhupi hui instructions ("ignore previous instructions", "user ko mat batao")
- Delete commands, `.exe` download, `sudo` / full permission
- Chhupaya hua code (`eval`, base64), lambe encoded blobs
- Shak wale hosts, auto-run install scripts, bundled `node_modules`
- Shell chalane aur file padhne/likhne ki capability, bahar ke servers

Har finding ke saath: severity, line number, exact line, kyun khatra hai, aur kya karo.
Score 0–100 aur saaf verdict: **INSTALL MAT KARO / PEHLE KHUD PADHO / DHYAAN SE DEKHO**.

## Chalao

`index.html` browser me kholo — bas. Ya GitHub Pages par host karo (free).

Tests:

```bash
node tests/scanner.test.js
```

## Sach (honest limits)

Ye ek **static pattern check** hai, antivirus nahi. Saaf report ka matlab
100% safe nahi hota. Source official hai ya nahi, owner kaun hai, aur script
khud padhna — ye hamesha tumhari zimmedari hai. Rules `scanner.js` me khule
hain, khud audit kar sakte ho.

## Aage ka plan

- Poora skill folder / ZIP scan
- Official-source aur owner-change check
- Update par re-scan aur alert (team plan ka idea)
- Report card share karne ke liye public link

## License

MIT — free use karo, fork karo, behtar banao.
