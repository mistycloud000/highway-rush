const icons:Record<string,string>={
 garage:'M2 20V8l10-5 10 5v12M6 20V10h12v10M6 14h12M6 17h12',
 start:'M5 19V4m0 1c4-4 9 4 15 0v10c-5 4-10-4-15 0M10 5v10m5-9v10M5 10c6-3 9 4 15 0',
 trophy:'M7 4h10v5c0 4-2 6-5 6s-5-2-5-6V4Zm0 2H3c0 4 1 6 5 6m9-6h4c0 4-1 6-5 6m-4 3v5m-4 0h8',
 stats:'M4 20V10h3v10H4Zm7 0V4h3v16h-3Zm7 0V7h3v13h-3Z',
 badge:'M8 13l-2 8 6-3 6 3-2-8M19 8a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM9 8l2 2 4-4',
 gear:'M10 2h4l.7 2.5 2 1.1 2.6-.7 2 3.5-1.8 1.9v3.4l1.8 1.9-2 3.5-2.6-.7-2 1.1L14 22h-4l-.7-2.5-2-1.1-2.6.7-2-3.5 1.8-1.9v-3.4L2.7 8.4l2-3.5 2.6.7 2-1.1L10 2Zm6 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 back:'M20 12H4m7-7-7 7 7 7',next:'M8 5l7 7-7 7',prev:'M16 5l-7 7 7 7',
 play:'M6 4l13 8-13 8Z',pause:'M8 5v14M16 5v14',again:'M4 9a8.5 8.5 0 1 1 0 6m0-11v6h6',
 radio:'M3 10v5m4-9v12m5-16v20m5-16v12m4-8v5',mute:'M4 10v5h4l5 4V6L8 10H4Zm13 0 5 5m0-5-5 5',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',share:'M9 14l6-5M7 8H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3M12 5h8v7M20 5l-5 4',
 timer:'M10 2h4m-2 0v3m6 2 2-2m0 8a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-8 0 4-4',
 road:'M5 20 9 4m6 0 4 16M12 5v2m0 4v2m0 4v3',
 endless:'M12 12c2-3 3-5 5.5-5a5 5 0 0 1 0 10C12 17 12 7 6.5 7a5 5 0 1 0 0 10c2.5 0 3.5-2 5.5-5Z',
 rain:'M5 15a5 5 0 0 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1 2 8m-10-2-2 6m7-6-3 8m6-5-1 3',
 pin:'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12Zm3-12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 coin:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-11 5V7h4a3 3 0 1 1 0 6H8m0 2h6',
 day:'M3 6h18v15H3V6Zm0 5h18M8 3v5m8-5v5m-8 8 3 2 5-5',lock:'M5 10h14v11H5V10Zm3 0V7a4 4 0 1 1 8 0v3m-4 5v2',
 check:'M4 13l5 5L20 6',folder:'M3 6h6l2 3h10v11H3V6Zm0 6h18',home:'M3 11l9-8 9 8v10h-6v-7H9v7H3Z',
 key:'M2 5h20v14H2zM5 9h1m3 0h1m4 0h1m3 0h1M5 12h1m3 0h1m4 0h1m3 0h1m-11 3h8',
 arrow:'M4 12h16m-6-6 6 6-6 6',
}
export const icon=(name:string)=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
const letters:Record<string,[number,string]>={
 H:[40,'M0 0H12V18H27V0H39V48H27V29H12V48H0Z'],
 I:[13,'M0 0H12V48H0Z'],
 G:[41,'M8 0H40V10H14L12 12V36L14 38H28V29H21V20H40V48H8L0 40V8Z'],
 W:[55,'M0 0H12L15 32L23 0H33L40 32L43 0H55L48 48H34L28 23L21 48H7Z'],
 A:[45,'M0 48L12 0H33L45 48H32L30 39H15L13 48ZM17 29H28L24 10H21Z'],
 Y:[42,'M0 0H14L21 18L29 0H42L27 30V48H15V30Z'],
 R:[41,'M0 0H33L40 7V24L33 31L42 48H28L20 32H12V48H0ZM12 10V22H26L28 20V12L26 10Z'],
 U:[40,'M0 0H12V35L15 38H25L28 35V0H40V40L32 48H8L0 40Z'],
 S:[39,'M8 0H39V10H14L12 12V17L14 19H31L39 27V40L31 48H0V38H25L27 36V31L25 29H8L0 21V8Z']
}
function word(t:string){
 let offset=0
 return Array.from(t).map(l=>{const [w,path]=letters[l],x=offset;offset+=w+3.5;return '<path transform="translate('+x+' 0)" d="'+path+'"/>'}).join('')
}
export const logo=`<svg class="logo" viewBox="0 0 324 108" role="img" aria-label="Highway Rush" fill-rule="evenodd" fill="currentColor"><g transform="translate(23 2) skewX(-12)"><g>${word('HIGHWAY')}</g><g transform="translate(0 54) scale(1.27 1.045)">${word('RUSH')}</g><path fill="#c6ff00" d="M227 54H246V104H227ZM252 54H269V104H252ZM275 54H291V104H275Z"/></g></svg>`
export const mini=`<svg class="mini" viewBox="0 0 526 53" role="img" aria-label="Highway Rush" fill-rule="evenodd"><g transform="translate(13 2) skewX(-12)" fill="white">${word('HIGHWAY')}<g transform="translate(307 0)" fill="#c6ff00">${word('RUSH')}</g></g></svg>`
export const html=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
