// Compact synthetic inventory, generated entirely in the visitor's browser.
self.onmessage = ({data:{org,query,sector,filter,offset,changes,tick}}) => {
  let total=0,low=0,maintained=0;
  const rows=[];
  for(let i=1;i<=10000;i++){
    const id=org+"-"+String(i).padStart(5,"0");
    const fleet=i%8;
    const code=(Math.imul(i,2654435761)+tick)>>>0;
    const mv=code%97===0?3100:3900+code%200;
    const maintenance=!!changes[id];
    if(!id.includes(query.toUpperCase()) || (sector!=="all"&&fleet!==+sector) ||
       (filter==="low"&&mv>=3400)||(filter==="service"&&!maintenance))continue;
    low+=Number(mv<3400);maintained+=Number(maintenance);
    if(total>=offset&&total<offset+20) rows.push({id,fleet,mv,maintenance,temp:10+code%4000/100});
    total++;
  }
  postMessage({rows,total,low,maintained});
};
