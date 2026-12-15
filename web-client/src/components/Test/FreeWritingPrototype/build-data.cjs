const fs=require('fs'),path=require('path');
const root=process.argv[2], out=process.argv[3];
const {templatesOf}=require(path.join(root,'migration/handwritingTemplates.js'));
const words=require(process.argv[4] || path.join(root,'functions/data/dictionary.json'));
const src=path.join(root,'migration/components/source');
const {medians}=JSON.parse(fs.readFileSync(path.join(src,'stroke-medians.json'),'utf8'));
const fallback=JSON.parse(fs.readFileSync(path.join(src,'animcjk-medians.json'),'utf8')).medians;
const ranks=new Map(words.filter(w=>w.q!==undefined).map(w=>[w.id,w.q]));
const file=templatesOf({medians,fallback,words,ranks});
const have=new Set([...file.chars]);
const sample=words.filter(w=>w.q!==undefined && [...w.simp].every(c=>have.has(c)) && [...w.simp].length<=3)
  .sort((a,b)=>a.q-b.q).slice(0,600)
  .map(w=>({s:w.simp,p:w.pinyin,m:w.meaning.split('/').slice(0,2).join('; ')}));
fs.writeFileSync(out,'window.TEMPLATES='+JSON.stringify(file)+';\nwindow.WORDS='+JSON.stringify(sample)+';\n');
console.log([...file.chars].length, ranks.size, sample.length, fs.statSync(out).size, sample.slice(0,5));
