// Turns the text of a German or English bill into shop, date, total and items.
{
const WORDS=[
 ['Household',/sp[üu]l|wasch|reinig|putz|m[üu]llb|k[üu]chenrol|toilettenp|alufol|frischhalt|batterie|kerze|schwamm|detergent|soap|clean|laundry|foil|bulb|gl[üu]hb|weichsp|duschgel|shampoo|zahnp|zahnb|toothp|deo\b|seife/i],
 ['Health',/tablet|ibuprofen|paracetamol|aspirin|nasenspray|pflaster|hustensaft|vitamin|salbe|apothek|pharmac/i],
 ['Eating out',/espresso|cappuccino|latte mac|pizza marg|d[öo]ner|burger menu|men[üu]\b|tagesgericht|trinkgeld|\btip\b/i],
 ['Other',/t-shirt|socken|hose|jacke|buch\b|zeitschr|geschenk|t[üu]te\b|tragetasche|carrier bag/i]];
const TOTAL=/^\W*(summe|gesamt(betrag|summe)?|total|zu\s*zahlen|endbetrag|rechnungsbetrag|amount\s*due|balance\s*due|grand\s*total|se?mme)\b/i;
const SKIP=/zwischensumme|sub-?\s?total|mwst|ust\b|steuer|\b[cs]?gst\b|\btax\b|\bvat\b|netto\b.*brutto|gegeben|r[üu]ckgeld|wechselgeld|\bbar\b|\bcash\b|change\b|visa|mastercard|girocard|kartenzahlung|ec-?karte|kreditkarte|tel[.:]|bon-?nr|beleg/i;
const PRICE=/^(.*?)[\s:]+(?:(?:[€$£₹¥]|Rs\.?|EUR|USD|GBP|INR|CHF)\s?)?(-?\s?(?:\d{1,3}(?:[.,]\d{3})+|\d{1,6})\s?[.,]\s?\d{2})\s?(-)?\s*(?:€|£|EUR|USD|GBP|INR|CHF)?\s*(?:[A-Z0-9*]{1,2})?\W*$/;
const QTY=/^\W*\d+(?:[.,]\d+)?\s*(?:stk\.?|st\.?|x|×|kg|g|pcs)?\s*(?:x|×|\*|a|à|@)?\s*(?:€\s*)?\d+[.,]\d{2}\b/i;
const num=s=>(s.includes('-')?-1:1)*Number(s.replace(/\D/g,''));
window.readReceipt=(text,monthFirst)=>{
 const lines=String(text).split('\n').map(l=>l.replace(/[|_~]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean),out={shop:'',date:'',total:null,items:[]};
 out.shop=(lines.slice(0,6).find(l=>(l.match(/\p{L}/gu)||[]).length>=2&&!PRICE.test(l)&&!/^(kassenbon|rechnung|receipt|quittung|beleg)\b/i.test(l))||'').replace(/^[^\p{L}\d]+|[^\p{L}\d.)]+$/gu,'').slice(0,60);
 const d=text.match(/\b(\d{1,2})[.\/](\d{1,2})[.\/](20\d\d|\d\d)\b/),i=text.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/);
 const ymd=i?[+i[1],+i[2],+i[3]]:d?[+(d[3].length===2?'20'+d[3]:d[3]),+d[monthFirst?1:2],+d[monthFirst?2:1]]:null;
 if(ymd&&ymd[1]>=1&&ymd[1]<=12&&ymd[2]>=1&&ymd[2]<=31)out.date=ymd.map((v,k)=>String(v).padStart(k?2:4,'0')).join('-');
 let name='';
 for(const l of lines){
  const m=l.match(PRICE);
  if(TOTAL.test(l)){if(m)out.total=num((m[3]||'')+m[2]);if(out.items.length)break;continue}
  if(SKIP.test(l)){name='';continue}
  // The price was misread: keep the item with an empty price for the person to fill in.
  const bad=!m&&out.shop&&l.match(/^(.*\p{L}{3}.*?)\s+\d{3,6}\s?[A-Z]?$/u);
  if(bad){name='';out.items.push([bad[1].slice(0,80),'',(WORDS.find(w=>w[1].test(bad[1]))||['Groceries'])[0]]);continue}
  if(!m){name=/\p{L}{3}/u.test(l)&&!/^eur\b/i.test(l)?l:'';continue}
  let label=m[1].trim(),amt=num((m[3]||'')+m[2].replace(/^-\s/,'-'));
  if(QTY.test(l)||!/\p{L}{2}/u.test(label)){
   // A quantity line such as "2 Stk x 1,29" explains the item above, unless that one had no price.
   if(!name||!QTY.test(l)&&!/^\W*\d*\W*$/.test(label))continue;
   label=name;
  }
  name='';
  label=label.replace(/\s+\d+[.,]\d{2}\s*(?:x|×|\*)\s*\d+$/i,'').replace(/^[^\p{L}\d]+|[^\p{L}\d.%)]+$/gu,'').slice(0,80);
  if(!label||!Number.isFinite(amt))continue;
  out.items.push([label,(amt/100).toFixed(2),(WORDS.find(w=>w[1].test(label))||['Groceries'])[0]]);
 }
 return out};
}
