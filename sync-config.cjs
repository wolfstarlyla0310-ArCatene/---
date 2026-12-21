const fs=require("node:fs");
const c=Object.fromEntries(fs.readdirSync("config").filter(x=>x.endsWith(".json")).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync("config/"+x))]));
fs.writeFileSync("config/defaults.js","window.DEFAULT_CONFIG="+JSON.stringify(c)+";");
