/* Local export only. Never create formulas from values supplied by the sheet. */
(function(){
  'use strict';
  async function load(){
    if(window.fflate)return window.fflate;
    await new Promise((ok,fail)=>{
      const script=document.createElement('script');script.src='/assets/js/vendor/fflate-0.8.2.js';
      script.onload=ok;script.onerror=()=>fail(Error('엑셀 저장 도구를 불러오지 못했습니다.'));
      document.head.append(script);
    });
    return window.fflate;
  }
  window.BW66Excel=async function(rows,sources,current){
    const [lib,res]=await Promise.all([load(),fetch('/assets/forms/students-v66.xlsx')]);
    if(!res.ok||!lib||rows.length>300)throw Error('학생 관리표 양식을 확인하세요.');
    const files=lib.unzipSync(new Uint8Array(await res.arrayBuffer()));
    if(!current())return;
    function update(index,values,start){
      const path='xl/worksheets/sheet'+index+'.xml',doc=new DOMParser().parseFromString(lib.strFromU8(files[path]),'application/xml');
      const cells=new Map(Array.from(doc.getElementsByTagName('c'),c=>[c.getAttribute('r'),c]));
      const make=(name,parent,text)=>{
        const x=doc.createElementNS(doc.documentElement.namespaceURI,name);parent.appendChild(x);
        if(text!==undefined)x.textContent=String(text);
        return x;
      };
      values.forEach((line,n)=>line.forEach((raw,i)=>{
        if(raw==null||raw===''||(index===1&&i===8))return;
        const address=String.fromCharCode((index===1?66:65)+i)+(start+n);
        const cell=cells.get(address);
        if(!cell)throw Error('엑셀 양식의 열을 확인하세요.');
        const x=String(raw).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
        cell.replaceChildren();
        if(index===1&&[1,2,7,12].includes(i)&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))){
          cell.setAttribute('t','n');make('v',cell,Date.parse(x)/86400000+25569);
        }else if(index===1&&i===9&&/^\d\d:\d\d$/.test(x)){
          cell.setAttribute('t','n');make('v',cell,(Number(x.slice(0,2))*60+Number(x.slice(3)))/1440);
        }else{
          cell.setAttribute('t','inlineStr');make('t',make('is',cell),x);
        }
      }));
      files[path]=lib.strToU8(new XMLSerializer().serializeToString(doc));
    }
    update(1,rows.map(r=>r.v.concat(r.contacts||[])),6);
    update(2,sources.map(x=>[x]),2);
    const file=new Blob([lib.zipSync(files,{level:5})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='브릿지원더_학생관리표_'+new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())+'.xlsx';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
})();
