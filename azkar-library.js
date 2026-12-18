'use strict';
(()=>{
 const groups=[
 ['day','أذكار اليوم','sun','وردك من الصباح إلى المساء.',[['morning','أذكار الصباح','لبداية يومك.'],['evening','أذكار المساء','لختام اليوم.'],['post-prayer','أذكار بعد الصلاة','ما يُقال بعد السلام.'],['day-night','أذكار اليوم والليلة','ذكر في أوقات اليوم والليلة.']]],
 ['rest','النوم والاستيقاظ','moon','أذكار قبل النوم وبعده.',[['night','أذكار الليل','ما ثبتت قراءته في الليل، دون تقييده بوقت النوم.'],['before-sleep','أذكار النوم','ما يُقال قبل النوم.'],['after-waking','أذكار الاستيقاظ','ذكر عند الاستيقاظ.'],['insomnia-fright','الفزع والاستيقاظ ليلًا','عند الفزع أو الاستيقاظ، لا كعلاج للأرق.'],['dreams','الأذكار المتعلقة بالمنام','ما ثبت في شأن الرؤيا.']]],
 ['worship','الصلاة والعبادة','mosque','أذكار في الصلاة وحولها.',[['before-prayer','قبل الصلاة','ما ثبت قبل الصلاة.'],['post-prayer'],['bow-prostration','الركوع والسجود','أذكار الركوع والسجود.'],['prayer-opening','دعاء الاستفتاح','ما ورد في أول الصلاة.'],['prayer-other','أذكار متنوعة في الصلاة','أذكار داخل الصلاة.']]],
 ['life','الحياة اليومية','door','أذكار عند أفعال اليوم المعتادة.',[['home','المنزل','الدخول والخروج.'],['mosque','المسجد','الدخول والخروج.'],['food','الطعام والشراب','أذكار الأكل والشرب.'],['clothing','اللباس','ما ورد عند اللباس.'],['travel','السفر','أذكار السفر.'],['riding','الركوب','ما ورد عند الركوب.'],['toilet','الخلاء','الدخول والخروج.']]],
 ['occasions','المناسبات والأحوال','spark','أذكار لمواقف الحياة المختلفة.',[['worry-distress','الكرب والهم','دعاء عند الشدة والهم.'],['fear','الخوف','ما ثبت عند الخوف.'],['illness','المرض','ما يقوله المريض.'],['patient-visit','زيارة المريض','دعاء للمريض عند زيارته.'],['rain','المطر','أذكار نزول المطر.'],['wind','الرياح','دعاء عند هبوب الريح.'],['thunder','الرعد','ما ثبت عند سماع الرعد.'],['sneezing','العطاس','الحمد والتشميت والرد.'],['congratulations-condolence','التهنئة والتعزية','ألفاظ ثابتة في مناسباتها.']]],
 ['praise','التسبيح والاستغفار','beads','ذكر الله بألفاظ مأثورة.',[['tasbih','التسبيح','تنزيه الله.'],['tahmid','التحميد','حمد الله.'],['takbir','التكبير','ذكر الله بالتكبير.'],['tahlil','التهليل','كلمة التوحيد.'],['istighfar','الاستغفار','طلب المغفرة.'],['salawat','الصلاة على النبي ﷺ','صيغ مأثورة.'],['hawqala','الحوقلة','ذكر لا حول ولا قوة إلا بالله.'],['miscellaneous','أذكار متنوّعة','أذكار مأثورة في أبواب مختلفة.'],['other','أوقات أخرى','أذكار من المكتبة الأصلية.']]],
 ['dua','الأدعية','hands','أدعية القرآن والسنة وأدعية عامة.',[['dua-quran','أدعية القرآن الكريم','من كلام الله تعالى.'],['dua-prophets','أدعية الأنبياء','أدعية وردت عن الأنبياء.'],['dua-forgiveness','المغفرة والتوبة','دعاء بالعفو والمغفرة.'],['dua-provision','الرزق','دعاء بطلب الرزق.'],['dua-parents','الوالدان','الدعاء للوالدين.'],['dua-distress','تفريج الكرب','دعاء عند الشدة.'],['dua-healing','الشفاء','دعاء للشفاء.'],['dua-general','أدعية عامة','دعاء في أمور الدين والدنيا.']]]
 ];
 const sections=new Map();for(const [, ,icon, ,rows] of groups)for(const [id,title,description] of rows)if(title)sections.set(id,{id,title,description,icon});
 const categoryOf=x=>Array.isArray(x.categories)&&x.categories.length?x.categories:x.occasion==='الصباح والمساء'?['morning','evening']:x.occasion==='الصباح'?['morning']:x.occasion==='المساء'?['evening']:['other'];
 const routine=globalThis.tadAzkarRoutineReviewed||{};
 const original=globalThis.tadAdhkar||[], more=[...(globalThis.tadAzkarVerifiedAdditions||[]),...(routine.entries||[])];
 const byId=new Map(original.map(x=>[x.id,x]));
 for(const x of more){
  if(!x?.id||!/^[\w-]+$/.test(x.id)||byId.has(x.id)||!x.reference||!/^https:\/\//.test(x.source)||!Array.isArray(x.categories)||!x.categories.some(c=>sections.has(c)))continue;
  let parts=null;if(x.kind==='quran-practice'){
    const ends=[[112,4],[113,5],[114,6]],src=x.contentSurahIds||[];if(src.length!==3||src.some((s,i)=>s!==ends[i][0]))continue;
    parts=ends.map(([surah,len])=>({surah,verses:Array.from({length:len},(_,i)=>tadQuranUI.at(surah,i+1))}));
    if(parts.some(p=>p.verses.some(v=>!v?.text)))continue;
  }
  let verses=null;if(x.quranRange){
    const [surah,first,last]=x.quranRange;if(![surah,first,last].every(Number.isSafeInteger)||first<1||last<first||last-first>100)continue;
    verses=Array.from({length:last-first+1},(_,i)=>tadQuranUI.at(surah,first+i));if(verses.some(v=>!v?.text))continue;
  }
  const steps=x.kind==='hadith-practice'&&x.repeatUnit==='each-step'&&Array.isArray(x.steps)&&x.steps.length>1&&x.steps.every(s=>typeof s.arabic==='string'&&s.arabic.trim()&&Number.isSafeInteger(s.repeatCount)&&s.repeatCount>=1&&s.repeatCount<=100)?x.steps:null;
  const arabic=typeof x.arabic==='string'?x.arabic:verses?.map(v=>v.text).join('\n')??(parts?.map(p=>p.verses.map(v=>v.text).join(' ۞ ')).join('\n')||(x.kind==='practice'&&x.instruction?x.instruction:steps?.map(a=>a.arabic).join('\n')));
  if(!arabic?.trim()||(x.kind==='hadith-practice'&&!steps))continue;
  byId.set(x.id,{...x,arabic,parts,steps,verses});
 }
 for(const [id,changes] of Object.entries(routine.refinements||{})){
  const entry=byId.get(id);if(entry)byId.set(id,{...entry,...changes,id:entry.id,categories:entry.categories});
 }
 const oldDua=globalThis.tadVerifiedSunnah?.dua||[], quran=globalThis.tadVerifiedDuaQuran?.dua||[], duaKeys=new Set();
 for(const d of [...quran,...oldDua]){
   if(d.ref||byId.has(d.id))continue;
   const kind=d.kind, arabic=kind==='quran'?d.verses.map(v=>v.arabic).join('\n'):d.arabic;
   const tags=d.categories.map(c=>`dua-${c}`).filter(c=>sections.has(c));
   if(!arabic||!tags.length)continue;
   const qref=kind==='quran'?`${d.source.chapterAr}، ${d.source.firstAyah}${d.source.lastAyah!==d.source.firstAyah?`–${d.source.lastAyah}`:''}`:null;
   byId.set(d.id,{...d,kind,arabic,source:kind==='quran'?'https://tanzil.net/':d.hadithUrl||null,reference:qref||d.reference||d.attributionLabel,occasion:kind==='quran'?'دعاء قرآني':kind==='general'?'دعاء عام غير منسوب':'دعاء مأثور',categories:['dua'],librarySections:tags,repeatTargets:{dua:null}});duaKeys.add(d.id);
 }
 const aliases={"istighfar":["morning","evening","istighfar"],"morning":["morning"],"sleep":["before-sleep"],"wake":["after-waking"],"tasbih-hamd-muslim-2692":["morning","evening","tasbih","tahmid"],"evening-abudawud-5068":["evening"],"post-prayer-salam-muslim-591":["post-prayer"],"home-leaving-abudawud-5095":["home"],"food-start-tirmidhi-1858":["food"],"food-forgot-tirmidhi-1858":["food"],"travel-outward-muslim-1342":["travel"],"misc-tasbih-bukhari-6406":["miscellaneous","tasbih","tahmid"],"hadith-distress-bukhari-6346":["worry-distress"],"quran-yunus-distress-21-87":["worry-distress"],"hadith-healing-bukhari-5743":["illness"],"quran-ayyub-affliction-21-83":["illness"]};
 function placements(x){return [...new Set([...categoryOf(x),...(x.librarySections||[]),...(x.topicAliases||[]),...(aliases[x.id]||[])])].filter(s=>sections.has(s));}
 function context(x,s,preferred='morning'){
   const tags=categoryOf(x);return tags.includes(s)?s:tags.includes(preferred)?preferred:tags[0];
 }
 const items=[...byId.values()];
 const getSection=id=>sections.get(id);
 const sectionItems=id=>{
  const list=items.filter(x=>placements(x).includes(id)),order=routine.order?.[id]||[];
  if(!order.length)return list;
  const rank=new Map(order.map((key,i)=>[key,i]));return list.sort((a,b)=>(rank.get(a.id)??order.length)-(rank.get(b.id)??order.length));
 };
 const validSlot=(x,k)=>categoryOf(x).includes(k);
 const types={dhikr:'ذكر مأثور',hadith:'دعاء مأثور',quran:'دعاء قرآني',general:'دعاء عام غير منسوب',practice:'إرشاد مأثور',athar:'أثر عن صحابي','hadith-practice':'ذكر بخطوات','quran-practice':'قراءة سور مأثورة','quran-verse':'نصّ قرآني'};
 globalThis.tadAzkarLibrary=Object.freeze({groups,items,byId,getSection,sectionItems,context,validSlot,placements,categoryOf,duaKeys,types,type:x=>types[x.kind]&&(duaKeys.has(x.id)||!['hadith','quran','general'].includes(x.kind))?x.kind:'dhikr'});
})();
