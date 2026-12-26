const imageExt='jpg,jpeg,png,webp,gif,bmp';
const mediaExt='mp4,webm,mov,mkv,avi,m4v,mp3,wav,m4a,aac,ogg,flac,opus';
const select=(key,label,options,value)=>({key,label,type:'select',options:options.map(x=>Array.isArray(x)?x:[x,x.toUpperCase()]),value});
const num=(key,label,value,min,max,step=1)=>({key,label,type:'number',value,min,max,step});
const txt=(key,label,value='',placeholder='')=>({key,label,type:'text',value,placeholder});
const fmt=(value='jpg')=>select('format','Output format',[['jpg','JPG (JPEG)'],['png','PNG'],['webp','WebP']],value);
const quality=(value=85)=>num('quality','Quality (%)',value,1,100);
const original=()=>select('format','Output format',[['original','Same format if supported'],['jpg','JPG'],['png','PNG'],['webp','WebP']], 'original');
const pages=()=>txt('pages','Page selection (blank = all)','','1,3-5');
const angle=()=>select('angle','Rotation',[['90','90° clockwise'],['180','180°'],['270','270° clockwise']], '90');
const make=(id,cat,icon,title,desc,accept,options=[],engine='native',notice='')=>({id,cat,icon,title,desc,accept:accept==='*'?'*':accept.split(','),options,engine,notice});
export const tools=[
make('application-photo','Applications','ID','Application photo','Fit a photo to exact pixel dimensions and target KB.',imageExt,[num('width','Width (px)',200,32,2000),num('height','Height (px)',230,32,2000),num('target','Maximum size (KB)',50,1,24000),select('format','Output format',['jpg','png','webp'],'jpg'),quality(90)],'native','Center-crops to your exact dimensions. Set the specifications from your application form; no official identity-document compliance is implied. If the target size cannot be reached, the output is labelled.'),
make('application-signature','Applications','SIG','Signature formatter','Fit an existing signature image onto a white canvas.',imageExt,[num('width','Width (px)',140,32,2000),num('height','Height (px)',60,16,2000),num('target','Maximum size (KB)',20,1,24000),select('format','Output format',['jpg','png','webp'],'jpg'),quality(90)],'native','Use only your own signature or an authorized signature image. This tool does not create a digital certificate or sign on your behalf.'),
make('application-certificates','Applications','PDF','Certificate bundle','Combine selected certificate photos into one PDF.',imageExt,[quality(80),num('maxdim','Maximum page image dimension',1600,320,3000)],'native','Order files before processing. Accepts certificate images, not existing PDFs; check legibility before submission.'),
make('image-convert','Images','IMG','Convert images','Convert JPG, PNG, WebP and more.',imageExt,[fmt(),quality()],'native','Animated images are converted to a single frame. Input decoding depends on your browser; JPG, PNG and WebP output are supported.'),
make('image-compress','Images','KB','Compress images','Reduce size, with an optional target in KB.',imageExt,[fmt(),quality(75),num('target','Target size in KB (0 = off)',0,0,24000)],'native','Target-size mode may reduce dimensions as well as quality. A precise target is not guaranteed.'),
make('image-resize','Images','↔','Resize images','Change width, height or both.',imageExt,[num('width','Width in pixels (0 = auto)',1200,0,6000),num('height','Height in pixels (0 = auto)',0,0,6000),original(),quality()]),
make('image-crop','Images','⌗','Crop images','Crop using pixel coordinates.',imageExt,[num('x','Left (x)',0,0,6000),num('y','Top (y)',0,0,6000),num('width','Crop width',500,1,6000),num('height','Crop height',500,1,6000),original(),quality()]),
make('image-rotate','Images','↻','Rotate & flip images','Rotate or mirror a photo.',imageExt,[select('angle','Rotation',[['0','None'],['90','90°'],['180','180°'],['270','270°']],'90'),select('flip','Flip',[['none','None'],['horizontal','Horizontal'],['vertical','Vertical']],'none'),original(),quality()]),
make('image-clean','Images','EXIF','Remove image metadata','Re-encode to remove original EXIF and GPS data.',imageExt,[fmt('png'),quality()],'native','Re-encoding removes original embedded metadata; output may contain browser-generated format metadata. Animation is flattened.'),
make('image-pdf','PDF','PDF','Images to PDF','Combine images into one PDF.',imageExt,[quality(85),num('maxdim','Maximum page image dimension',1800,320,3000)],'native','Files are placed in upload order. Transparency is flattened to white.'),
make('pdf-merge','PDF','PDF','Merge PDF','Combine multiple PDF documents.','pdf',[],'pdf'),
make('pdf-split','PDF','PDF','Split PDF','Create a separate PDF for every page.','pdf',[],'pdf'),
make('pdf-extract','PDF','PDF','Extract & reorder pages','Select pages and change their order.','pdf',[pages()],'pdf','Enter pages in the order you want. Repeated page numbers duplicate pages.'),
make('pdf-remove','PDF','PDF','Remove PDF pages','Delete pages from a document.','pdf',[txt('pages','Pages to remove','1','1,3-5')],'pdf'),
make('pdf-rotate','PDF','PDF','Rotate PDF','Rotate selected pages.','pdf',[pages(),angle()],'pdf'),
make('pdf-number','PDF','PDF','Add page numbers','Add page numbers only when requested.','pdf',[pages()],'pdf'),
make('pdf-images','PDF','IMG','PDF to images','Export pages as JPG or PNG.','pdf',[pages(),select('format','Output format',['png','jpg'],'png'),num('scale','Render scale',1.5,.5,3,.25)],'pdf'),
make('pdf-text','PDF','TXT','PDF to text','Extract selectable text from PDF.','pdf',[pages()],'pdf','Scanned pages without text require OCR.'),
make('pdf-docx','PDF','DOC','PDF to Word (text)','Create editable DOCX from extracted text.','pdf',[pages()],'pdf','Text-only conversion. Original layout, tables, fonts and images are not preserved.'),
make('pdf-compress','PDF','KB','Compress PDF (raster)','Rebuild PDF pages as compressed images.','pdf',[num('scale','Render scale',1,.5,2,.25),quality(60)],'pdf','Lossy: removes searchable text, links, form fields and vector quality. Output may be larger than the original.'),
make('ocr','Images','OCR','Image to text (OCR)','Extract printed English text from images.',imageExt,[],'ocr','English recognition; results depend on image quality. Downloads an offline-capable language model on first use.'),
make('csv-json','Data','JSON','CSV to JSON','Convert rows into JSON objects.','csv,tsv',[select('delimiter','Separator',[['comma','Comma'],['tab','Tab'],['semicolon','Semicolon']],'comma')]),
make('json-csv','Data','CSV','JSON to CSV','Convert JSON records into a spreadsheet-ready table.','json'),
make('json-format','Data','{}','Format JSON','Validate and prettify or minify JSON.','json',[select('style','Formatting',[['pretty','Pretty (2 spaces)'],['compact','Minified']],'pretty')]),
make('csv-excel','Data','XLS','CSV to Excel','Create an XLSX workbook.','csv,tsv',[],'native','All input cells are preserved as text.'),
make('excel-csv','Data','CSV','Excel to CSV','Export each worksheet separately.','xlsx',[],'native','Values only; legacy XLS/ODS, formulas, dates as formatted text, and styling are not preserved.'),
make('docx-text','Documents','TXT','Word to text','Extract paragraphs from DOCX.','docx'),
make('text-docx','Documents','DOC','Text to Word','Create an editable Word document.','txt,md'),
make('md-html','Documents','HTML','Markdown to HTML','Convert headings, lists and code blocks to HTML.','md,markdown,txt',[],'native','Basic Markdown conversion; embedded HTML is escaped.'),
make('pptx-text','Documents','TXT','PowerPoint to text','Extract slide text into a TXT file.','pptx'),
make('zip-create','Files','ZIP','Create ZIP archive','Compress files into a single ZIP.','*'),
make('zip-extract','Files','ZIP','Extract ZIP','Unpack standard ZIP files.','zip',[],'native','Encrypted, ZIP64 and multi-volume archives are not supported. Nested paths are flattened to safe filenames.'),
make('gzip','Files','GZ','GZIP compress','Compress each file into GZIP.','*'),
make('gunzip','Files','GZ','GZIP decompress','Restore files compressed with GZIP.','gz,gzip'),
make('rename','Files','ABC','Batch rename','Apply a prefix and sequential number.','*',[txt('prefix','Filename prefix','file'),num('start','Start number',1,0,100000)]),
make('metadata','Files','INFO','File information','Export name, size, type and modified date.','*'),
make('hash','Files','SHA','File checksum','Calculate SHA-256 or SHA-512.','*',[select('algorithm','Algorithm',['SHA-256','SHA-512'],'SHA-256')]),
make('duplicates','Files','≡','Find duplicate files','Detect exact duplicates by SHA-256.','*'),
make('audio-wav','Media','WAV','Trim PCM WAV','Trim uncompressed WAV safely without codec decoding.','wav',[num('start','Start seconds',0,0,86400,.1),num('end','End seconds (0 = full)',0,0,86400,.1)],'native','Accepts uncompressed mono/stereo PCM WAV only. Other codecs require the optional media engine.'),
make('media-convert','Media','MP4','Convert video','Convert common video formats.','mp4,webm,mov,mkv,avi,m4v',[select('format','Output format',['mp4','webm','mov','mkv'],'mp4'),num('crf','Quality / compression (lower = higher quality)',23,15,45),num('start','Start seconds',0,0,86400,.1),num('end','End seconds (0 = full)',0,0,86400,.1)],'media','This tool downloads a large WebAssembly engine. Recommended for desktop and small files.'),
make('media-audio','Media','MP3','Convert or extract audio','Convert audio or extract a video soundtrack.',mediaExt,[select('format','Output format',['mp3','wav','ogg','flac','m4a'],'mp3'),num('bitrate','Bitrate (kbps; lossy formats)',128,32,320),num('start','Start seconds',0,0,86400,.1),num('end','End seconds (0 = full)',0,0,86400,.1)],'media'),
make('video-gif','Media','GIF','Video to GIF','Create an animated GIF from the first 15 seconds.','mp4,webm,mov,mkv,avi,m4v',[num('start','Start seconds',0,0,86400,.1)],'media'),
make('video-compress','Media','KB','Compress video','Re-encode video using quality-based compression.','mp4,webm,mov,mkv,avi,m4v',[select('format','Output format',['mp4','webm'],'mp4'),num('crf','Quality / compression (higher = smaller)',30,18,45)],'media','Compression is lossy and may not reduce already optimized files.')
];
export const categories=['All','Applications','PDF','Images','Documents','Data','Media','Files'];
export const compatible=(tool,files)=>Boolean(tool)&&(!files.length||files.every(f=>tool.accept==='*'||tool.accept.includes(f.name.includes('.')?f.name.split('.').pop().toLowerCase():'')));
export function infer(files){const e=files[0]?.name.split('.').pop().toLowerCase();if(files.every(f=>imageExt.split(',').includes(f.name.split('.').pop().toLowerCase())))return 'image-convert';if(e==='pdf')return files.length>1?'pdf-merge':'pdf-images';if(e==='csv'||e==='tsv')return 'csv-json';if(e==='json')return 'json-csv';if(e==='zip')return 'zip-extract';if(e==='docx')return 'docx-text';if(e==='xlsx')return 'excel-csv';if(e==='pptx')return 'pptx-text';if(e==='txt'||e==='md')return 'text-docx';if(e==='gz')return 'gunzip';if(mediaExt.split(',').includes(e))return e==='wav'?'audio-wav':(['mp3','m4a','aac','ogg','flac','opus'].includes(e)?'media-audio':'media-convert');return 'zip-create';}
