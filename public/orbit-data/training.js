;(()=>{
"use strict";
const views = {
  overview: [
    [".ob-hero .ob-actions .primary","Start with a frozen reading","Open this investigation to compare two aircraft. Or choose Next to look around the overview first."],
    [".ob-facts","Read the scale","The 120 vehicles share one replay. The flight trials and endurance packets come from separate tests."],
    [".ob-bytes","Decode a header","Select a pair of bytes. Each pair tells the receiver something different about the message."],
    ["#tested .ob-link","Check the evidence","Open the session totals to see which seconds counted toward the 24 hours."]],
  mission: [
    ['[aria-label="Replay second"]',"Choose a second","Drag the timeline. Each position selects one recorded second for all five groups."],
    [".ob-split .ob-kv div:nth-child(2)","Check packet age","Zero means a fresh update. If the age climbs, the display is holding an older value."],
    [".ob-trace h3","Find the source","Check when this vehicle last reported. The dots below show the history up to your selected second."]],
  fleet: [
    ['[aria-label="Condition"]',"Find low batteries","Choose Low voltage to narrow the inventory."],
    ['[aria-label="Role"]',"Try Operator","Switch roles to select devices and schedule simulated service."],
    [".ob-history h2","Check your changes","Service actions appear here. Reloading clears this browser exercise."]],
  signals: [
    [".ob-brief button:first-child","Start clean","Choose the first preset. The tone repeats 12 times per second."],
    [".ob-brief button:nth-child(2)","Add interference","Choose the second preset. The waveform gets harder to read. Check whether the strongest frequency changes."],
    [".ob-brief button:last-child","Try 90 Hz","Select this preset to exceed half the sample rate."],
    [".ob-peak","Read the result","With 90 Hz selected, the peak appears at 38 Hz. The instrument samples too slowly to tell them apart."]],
  autonomy: [
    ['[data-flight-options] button:nth-of-type(2)',"Choose a GPS outage","Select the 25-second outage. The flight starts at home."],
    ['[aria-label="Flight time"]',"Move through the flight","Drag the slider. Watch the orange estimate and white aircraft separate when GPS drops out."],
    ['[data-flight-distance]',"Check where it landed","This is the worst landing across 200 trials. Compare it with the permanent outage."]],
  experiments: [
    [".ob-load-chart button:nth-of-type(6)","Compare batch times","Select 10,000 devices at 5 Hz. Each batch has 200 ms before the next one is due."],
    ["#evidence h2","Follow a missed packet","Open a second in the receiver log to see which aircraft stopped reporting."],
    ["#navigation h2","Question a successful landing","All trials ended in a landing. Look at the distance from home to see how outcomes differed."],
    ["#endurance h2","Count the cycles","The audit adds three sessions and leaves out the gaps between them."]],
  architecture: [
    [".ob-flow .ob-actions button:first-child","Choose a path","Choose Mission replay to follow the battery reading."],
    [".ob-track button:nth-child(3)","Inspect a stage","Select the highlighted stage. Its input, output and failure case appear below."],
    [".ob-explain > div:last-child","See how it can fail","Read the failure case here. Switch paths above to compare the separate database experiment."]],
  engineering: [
    [".ob-notes article:first-child .ob-link","Reproduce the discrepancy","Follow this link to the instant the receiver kept the previous battery voltage."],
    [".ob-notes article:nth-child(4) .ob-link","Test the alarm labels","Open the swap experiment. A correct total can still identify the wrong vehicle."],
    [".ob-notes article:last-child .ob-link","Audit the total","Check why the simulated day was kept separate from the recorded sessions."]],
};


// Adapters only change display tabs. Never start a job, pair a phone or transmit a command.
views.tutorial=[
 [".ob-guide ol","Find your place","Five markers track the recorded incident. Back and Next move the replay only when you choose."],
 [".ob-spotlight","Read the highlighted evidence","Compare the aircraft at the same second. A missed packet can leave an old voltage on screen."],
 [".ob-guide .primary","Work the case","Finish this orientation, then use the investigation controls. Answer the checkpoint before moving past the alarm."]];
views.flight=[
 ["#catalog","Identify the source","The catalog number identifies the real object. Its position is predicted. Check the element epoch before relying on the track.",null,["#object","The title identifies the tracked object. Check Sources for the orbit data before interpreting its predicted position."],["#source","Sources identifies the orbital data behind the prediction. A simulated health reading does not come from the tracked spacecraft."]],
 ...["Telemetry","Radio","Packets","GOES"].map((name,i)=>["#tabs button:nth-child("+(i+1)+")",name,[
 "Read voltage alongside freshness. If a sample freezes, check packet delivery before diagnosing a battery.",
 "Compare signal and noise. A falling margin predicts decoding trouble. Inspect the spectrum before changing the modem.",
 "Compare sequence gaps with rejects. Download a capture to distinguish wire loss from decoder rejection.",
 "Check the observation timestamp. GOES readings can be cached or unavailable. They are independent of simulated health."][i],"tab"]),
 ["#fault","Fault exercises","Check the baseline and selected disturbance before injecting anything. Use the isolated practice bench first."],
 ["#systems","Mission systems","Open this panel for services, radio, hardware models and evidence. A separate walkthrough is available inside."]];
views.systems=["Fleet","Services","Modem","Bench","Verification","Journal"].map((name,i)=>['[data-section="'+name+'"]',name,[
 "Check the chosen catalog object and relay path. Changing the flight archives the session. Inspect the current path first.",
 "Compare service availability across nodes. Common gaps point to a shared path. Check the ground endpoint before blaming a single vehicle.",
 "Compare the noise setting and error correction before interpreting errors. Change one parameter per controlled measurement.",
 "Inspect which checks have evidence. Unavailable hardware is different from a failed test. Never infer hardware timing from software.",
 "Check completion and delivery counts against expected totals. A simulated day measures state progression, not uptime.",
 "Match the session, timestamp and evidence before drawing a conclusion. Record the cause, action and confirming observation."][i],"tab"]);
views.lab=["Orbit","Flight computer","Telemetry","Transfer frames","Network","File delivery","Instruments","Verification","Evidence"].map((name,i)=>['#tabs [data-tab="'+i+'"]',name,[
 "Follow eclipse and charge together. A falling battery in sunlight calls for a power budget check.",
 "Compare task cost with deadlines. If health work waits behind other tasks, inspect mutex ownership and priority inheritance.",
 "Select a sample and match its raw bytes to the dictionary. Check length before decoding signed values.",
 "Follow the virtual channel count. After loss discard incomplete fragments until a valid packet boundary.",
 "Compare transmitted and received totals. Delay, reordered delivery and missing packets leave different traces.",
 "Compare both CFDP modes. A file is ready only when coverage and integrity checks pass. Inspect requested ranges.",
 "Use a rising trigger inside the signal swing. Compare the time trace with the spectral peak. Look for aliasing before diagnosing a new tone.",
 "Check independent decoder differences. Reproduce a mismatch from the same input bytes before changing a decoder.",
 "Match the run identifier to the capture, transfer frames and file results. Preserve the original for replay."][i]+" If empty, select a saved run after leaving the tour.","tab"]);
views.station=[
 ["#settings","Pass setup","Inspect the profile and expected packet count before a pass. One controlled impairment is easier to isolate."],
 ["#launch","Execution boundary","This control starts a local simulation. The tour never starts it. Compare baseline and impaired runs with matching configuration."],
 ["#total","Packet stream","Watch packet counts against elapsed time. If the count stalls, inspect the socket and capture before blaming the decoder."]];
views.multi=[
 ["#scenario","Choose a failure","Start with nominal behavior. Compare one disturbance at a time to separate a lost link from a stuck worker."],
 ["#policy","Contact windows","Synchronized gaps can load the queue all at once. Compare with staggered access."],
 ["#capacity","Storage limits","Compare pending work with capacity. A full queue can turn a temporary outage into permanent loss."],
 ["#simulate","Check a run","Run only when ready. Check delivery totals and compare the evidence against the same seed."]];
views.continuous=[
 ["#signal","Producer status","Check that the reporting process is advancing. A connected page can still hold old samples."],
 ["#domain","Scope the fault","Choose a domain. Compare affected and unaffected groups to locate a shared failure.",null,["#control","No worker snapshot is available. Check the coordinator before starting a run. Domain selection appears after workers report."]],
 ["#failure","Predict a symptom","Clock faults should affect timing. A partition should age samples. Practice in isolation before changing a running simulation.",null,["#signal","Without worker data, a missing sample cannot identify a vehicle fault. Check whether the coordinator is connected and advancing."]],
 ["#inject","Control boundary","Only the operator should inject a disturbance. After recovery, verify fresh samples and lock separately.",null,["#control","The tour leaves the worker stopped or disconnected. Once connected, start or resume manually and check fresh ticks before testing faults."]]];
views.incident=[
 ["#chart","Find the divergence","Compare demand with committed groups. Record the first second where the two diverge."],
 ["#first","Locate the onset","Inspect the table at that second and one sample earlier. Count from second zero."],
 ["#cause","Isolate a stage","A growing input queue points to a slower downstream stage. Check its throughput against demand."],
 ["#prediction","Predict the rerun","Estimate permanent loss after the change. Record a prediction before checking the rerun."]];
views.air=[
 ["#pick","Choose a flight","Compare normal GPS with an outage using the same simulated inputs."],
 ["#at","Scrub the recording","Look for separation between the position estimate and the reference once fixes stop."],
 ["#err","Position error","A small final error can hide large drift during flight. Check the worst miss across the full set."]];
views.watch=[
 ["#source","Check the source","Distinguish private simulated updates from recorded replay. This training never reads the pairing code."],
 ["#flags","Read the count","A zero count is meaningful only when the last committed tick is recent."],
 ["#locks","Check timing","If fewer groups are locked, compare timestamps before diagnosing a measurement fault."],
 ["#message","Diagnose a gap","Read the connection notice before reconnecting. Confirm that new samples arrive after recovery.",null,["#tick","Compare the displayed second with the next committed update. A paused replay holds its tick by design. In live mode, check the feed status if it stops."],["#source","Check whether the source is connecting, replaying or disconnected before interpreting missing updates."]]];
views.scale=[
 ["#org","Organization boundary","Device identifiers can repeat across organizations. Confirm the scope before interpreting a record."],
 ["#connect","Reader access","Use a local reader for inspection. The training never submits a key. A rejected role is not a failed sensor."],
 ["#status","Freshness","Compare socket status with the last commit. A heartbeat does not prove that devices are advancing." ]];
const defaults={overview:'packet',tutorial:'fdir',mission:'fdir',signals:'dsp',architecture:'packet',fleet:'queue',engineering:'test',autonomy:'navigation',experiments:'test',lab:'decode',flight:'orbit',systems:'link',multi:'network',continuous:'clock',incident:'queue',scale:'queue',air:'navigation',station:'capture',watch:'access'};


// Each model returns the instrument readings and its acceptance check for one sample.
// Arguments are the sample index and whether the disturbance is present.
const lessons = {};
function lesson(id,title,why,normal,task,clue,cause,other,fix,wrong,model) {
  lessons[id]={id,title,why,normal,task,clue,cause,other,fix,wrong,model};
}
const sample=(fields,ok,trace)=>({fields,ok,trace});
lesson('orbit','Spacecraft power','A spacecraft can keep moving normally while its battery drains. During eclipse the array contributes no power. The battery supplies the difference between generation and load.',
'Each step is one minute. A positive margin charges the battery. A negative margin consumes stored energy. This simplified model starts at 40 Wh.',
'Compare array power with bus demand. Restore a nonnegative margin in sunlight.','Subtract load from array output before looking at the battery total.',
'Load exceeds generation','Receiver lost contact','Shed 12 W of optional load','Increase the radio load',
(i,b)=>{const load=b?38:26,margin=30-load;return sample({'Array':'30 W','Bus demand':load+' W','Battery':(40+i*margin/60).toFixed(2)+' Wh','Margin':margin+' W'},margin>=0,margin)});
lesson('packet','Space packet header','The first 16 bits contain several fields. A reader masks the low 11 bits to get the application identifier. The last word stores the number of data octets minus one.',
'For this CCSDS profile, 00 2A identifies stream 42. A length word of seven requires eight data bytes after the six-byte header. Reject a short buffer before reading it.',
'Inspect the header and available bytes. Decide whether this packet can enter the decoder.','Compute six plus the stored length plus one. Compare with the captured size.',
'Truncated data field','Sequence rollover','Reject and request an intact copy','Read past the captured bytes',
(i,b)=>{const h=[0,42,192,5+i,0,7],n=b?13:14,need=7+(h[4]<<8)+h[5];return sample({'Header':h.map(v=>v.toString(16).padStart(2,'0')).join(' ').toUpperCase(),'APID':((h[0]<<8)|h[1])&2047,'Buffer':n+' bytes','Required':need+' bytes'},n===need,n)});
lesson('decode','Telemetry decommutation','Packets pack measurements into bytes. A decommutator uses the mission dictionary to recover offset, byte order, signedness and units. A plausible-looking number can still be wrong.',
'These two bytes are a big-endian signed temperature in hundredths of a degree. The reference sensor is near 27 °C. Check raw bytes before changing a limit.',
'Compare the raw bytes and the independent temperature probe. Recover a reading within 1 °C.','Work out which byte contributes multiples of 256.',
'Byte order reversed','Low battery','Decode most significant byte first','Raise the thermal limit',
(i,b)=>{const raw=2690+i,ms=raw>>8,ls=raw&255,v=b?(ls<<8)+ms:raw,t=(v>=32768?v-65536:v)/100;return sample({'Bytes':[ms,ls].map(x=>x.toString(16).padStart(2,'0')).join(' '),'Probe':'27 °C','Decoded':t.toFixed(2)+' °C'},Math.abs(t-27)<1,t)});
lesson('frames','TM transfer frames','A transfer frame can carry parts of several packets. The receiver tracks each virtual channel separately. Joining fragments across a lost frame can produce a believable but false packet.',
'For this nonextended TM example, the eight-bit virtual channel count wraps from 255 to 0. The first header pointer locates the next packet start in the data field.',
'Find a discontinuity and choose where the receiver should resume parsing.','Check the count modulo 256. The first six bytes continue a previous packet.',
'Missing frame on this channel','Normal rollover','Drop orphan bytes and resume at pointer 6','Join the old fragment at byte zero',
(i,b)=>{const prev=(254+i)%256,n=(prev+1+(b?1:0))%256;return sample({'VC ID':2,'Previous count':prev,'Current count':n,'First header pointer':6},n===(prev+1)%256,n)});
lesson('linux','Linux socket ownership','A receiver can be healthy and still miss every UDP datagram if it listens on a different address or port. In a Linux lab, ss -lunp lists listening UDP sockets. Process details depend on permissions.',
'Compare the local socket endpoint with the packet destination in the same network namespace. These are simulated command results. No command runs on your machine.',
'Route the test stream to the listening socket. Watch which counter starts moving.','UDP has no connection handshake. Inspect ports before changing timeouts.',
'Destination port mismatch','Slow storage','Send to the bound port','Increase the retry timeout',
(i,b)=>sample({'ss -lun':'127.0.0.1:47001','Destination':'127.0.0.1:'+(b?47002:47001),'Sent':i+1,'Read':b?0:i+1},!b,b?0:i+1));
lesson('capture','Wireshark packet analysis','A capture filter selects what is recorded. A display filter only changes what you see. An empty display alone cannot prove a link failed.',
'In Wireshark, udp.dstport == 47001 selects traffic sent to the receiver. The corresponding capture syntax is udp dst port 47001. This packet list is synthetic.',
'The capture contains traffic. Recover the forward stream in the display without recapturing.','Compare the source and destination fields with the direction of the display filter.',
'Filter selects the reverse direction','Packet checksum failed','Use udp.dstport == 47001','Discard the capture',
(i,b)=>{const packets=Array.from({length:i+1},(_,j)=>({src:52000+j,dst:47001}));const n=packets.filter(p=>p[b?'src':'dst']===47001).length;return sample({'UDP source':52000+i,'Destination':47001,'Display filter':b?'udp.srcport == 47001':'udp.dstport == 47001','Shown / captured':n+' / '+packets.length},n===packets.length,n)});
lesson('network','Downlink timing','Waiting for each acknowledgment leaves the link idle during propagation. A window allows several groups to travel while earlier receipts are in flight.',
'This delay-only model has a 100 ms round trip and a target of 40 groups per second. Divide the window by round-trip seconds for the ideal ceiling. Bandwidth and loss further reduce it.',
'Keep the outgoing queue from growing without dropping measurements.','Count how many groups are produced during a single round trip.',
'Too few groups in flight','Packet byte order','Allow four outstanding groups','Serialize every transmission',
(i,b)=>{const w=b?1:4,q=(i+1)*(4-w);return sample({'Window':w,'Round trip':'100 ms','Ceiling':10*w+' groups/s','Waiting':q},q===0,q)});
lesson('cfdp','CFDP file delivery','File segments have offsets. Receiving an end-of-file message does not prove every byte arrived. In acknowledged operation a receiver can report missing ranges with a NAK.',
'Four segments of 256 bytes make a 1,024-byte file. Ranges here exclude the end offset. Check coverage before verifying the checksum. Unacknowledged delivery has no CFDP retransmission exchange.',
'The acknowledged receiver has EOF. Restore the file without repeating already received segments.','Sort offsets and find the first hole. Each segment spans 256 bytes.',
'Missing middle segment','Duplicate EOF only','NAK bytes [512, 768)','Publish the partial file',
(i,b)=>{const offsets=[0,256,512,768].filter(n=>!b||n!==512);return sample({'Mode':'Acknowledged','Offsets':offsets.join(', '),'Covered':offsets.length*256+' / 1024 B','EOF received':'Yes · check '+(i+1)},offsets.length===4,offsets.length*256)});
lesson('rtos','RTOS deadlines','An urgent task can wait behind a lower-priority mutex owner while intermediate work preempts the owner. That delay can make a health check miss its deadline.',
'The lock owner needs 2 ms. The health task needs 1 ms and has a 5 ms deadline. Priority inheritance lets the owner finish before unrelated intermediate work in this schedule.',
'Meet the deadline without disabling the health task.','Which task needs CPU time before the health task can acquire its mutex?',
'Priority inversion','Incorrect sensor scale','Inherit priority while holding the mutex','Raise the intermediate task priority',
(i,b)=>{const wait=2+(b?4+i%3:0);return sample({'Owner work':'2 ms','Lock wait':wait+' ms','Health finishes':wait+1+' ms','Deadline':'5 ms'},wait+1<=5,wait+1)});
lesson('embedded','Embedded battery supervisor','A missing read is not evidence of a healthy battery. The supervisor should retain low readings across gaps and require fresh healthy readings for recovery.',
'ORBIT uses three fresh samples below 3,300 mV for low-voltage protection. Five healthy readings at or above 3,500 mV contribute to recovery. These are lab rules.',
'Step through alternating low readings and gaps. Check the mode on sample five.','Track how many valid low readings have arrived even when there is a gap.',
'Gap clears low evidence','Sensor reports high voltage','Preserve low count across gaps','Treat each gap as healthy',
(i,b)=>{let count=0;for(let k=0;k<=i;k++){if(k%2===0)count++;else if(b)count=0}return sample({'Input':i%2?'Missing':'3100 mV','Low count':Math.min(count,3),'Mode':count>=3?'SAFE':'NORMAL'},i>=4&&count>=3,count)});
lesson('scope','Virtual oscilloscope','The trigger aligns repeated records to a voltage crossing. If the level lies outside the waveform, a normal trigger can wait forever even when a signal is present.',
'This generated 10 Hz sine spans −1 to +1 V. A rising trigger near the midpoint gives a stable reference. One period is 100 ms.',
'Recover a stable rising-edge acquisition without changing the source.','Compare the selected trigger level with the peak voltage.',
'Trigger outside range','No input power','Set rising trigger to 0 V','Set trigger to +3 V',
(i,b)=>{const level=b?1.5:0,w=Array.from({length:64},(_,k)=>Math.sin((k+i)*Math.PI/16));const n=w.findIndex((v,j)=>j>0&&w[j-1]<level&&v>=level);return sample({'Peak to peak':'2 V','Trigger':level+' V','First crossing':n<0?'Waiting':n+' samples'},n>=0,w)});
lesson('dsp','Spectrum and sampling','A spectrum separates a sampled signal into frequency bins. A high tone can fold into a lower bin when the sampling rate is too low. Repeated measurements then agree on the wrong frequency.',
'This synthetic tone is 90 Hz. Sample above twice its frequency with adequate filtering. The graph shows magnitudes computed from one second of samples.',
'Compare the input with the peak. Make the recovered frequency agree with the generator.','Compare 90 Hz with half the sample rate. More amplitude cannot change the sample spacing.',
'Aliasing','Low amplitude','Sample at 256 Hz','Increase gain only',
(i,b)=>{const fs=b?128:256,w=Array.from({length:fs},(_,j)=>Math.sin(2*Math.PI*90*j/fs+i));const mag=Array.from({length:fs/2},(_,k)=>Math.hypot(...[Math.cos,Math.sin].map(f=>w.reduce((s,v,j)=>s+v*f(2*Math.PI*k*j/fs),0)))*2/fs);const peak=mag.indexOf(Math.max(...mag));return sample({'Sample rate':fs+' Hz','Input':'90 Hz','Peak':peak+' Hz'},peak===90,mag)});


lesson('link','Radio link margin','A demodulator needs enough signal relative to noise. Compare received signal-to-noise ratio with the requirement for the chosen mode. This is a scalar demonstration, not a link budget for an actual spacecraft.',
'Margin equals measured SNR minus the required SNR. Negative margin means the chosen mode is outside the modeled operating point.',
'Recover a positive margin on a weak pass by choosing a more robust mode.','Compare available decibels with the demodulator requirement.',
'Insufficient margin','Clock acquiring lock','Use lower-rate coding at 4 dB','Choose faster mode at 12 dB',
(i,b)=>{const snr=6+i%3,required=b?10:4;return sample({'Received SNR':snr+' dB','Required':required+' dB','Margin':snr-required+' dB'},snr>=required,snr-required)});
lesson('fdir','Fault isolation and recovery','A lost packet and a damaged packet both age the display. Check the integrity counter to separate a bad message from complete silence.',
'This receiver accepts one update each second. A rejected message keeps the old voltage and its timestamp. A new valid reading can reveal an underlying battery problem.',
'Restore trustworthy measurements without bypassing validation. Then decide whether the battery needs attention.','Compare the arrival counter with the rejection counter.',
'Packets arrive damaged','No packets arrive','Repair the link and validate a fresh sample','Disable the checksum',
(i,b)=>sample({'Packets seen':i+1,'Rejected':b?i+1:0,'Age':(b?i+1:0)+' s','Display':b?'4.00 V':'3.10 V · LOW'},!b,b?4:3.1));
lesson('clock','Clock acquisition','Comparing vehicle timestamps against ground time requires an offset estimate. An old estimate should expire after a long outage. Fresh data alone cannot establish clock lock.',
'This simplified reacquisition model needs five consecutive usable probes. Check the lock state separately from packet age.',
'Restore trustworthy time after a gap. Trace five probes and check whether they are usable.','An asymmetric path can bias a clock estimate even if data keeps arriving.',
'Timing probes rejected','Sensor voltage too low','Restore the calibrated timing path','Trust the expired offset',
(i,b)=>{const n=b?0:i+1;return sample({'Data age':'0 s','Usable probes':n,'Clock':n>=5?'Locked':'Acquiring','Path asymmetry':b?'50 ms':'0 ms'},n>=5,n)});
lesson('navigation','Navigation without GPS','Dead reckoning integrates velocity. A small bias accumulates into position error. A touchdown can still be far from the intended landing site.',
'This one-dimensional exercise uses a 0.8 m/s bias and five-second samples. It illustrates drift independently of the recorded aircraft estimator. The target is less than 2 m error.',
'Compare the estimated position with an independent reference and reduce the drift.','How much error does the speed bias add every five seconds?',
'Accumulating velocity bias','A missing database receipt','Correct the bias using the reference','Continue integrating unchanged',
(i,b)=>{const t=5*(i+1),speed=b?5.8:5;return sample({'Time':t+' s','Reference':t*5+' m','Estimate':(speed*t).toFixed(1)+' m','Error':((speed-5)*t).toFixed(1)+' m'},Math.abs(speed-5)*t<2,(speed-5)*t)});
lesson('queue','Storage and backpressure','A successful HTTP acceptance can mean that work is queued. A committed receipt establishes that storage finished. Watch pending work as well as requests per second.',
'10,000 devices reporting at 5 Hz produce 50,000 records each second. This model starts empty with a fixed writer capacity and no drops.',
'Stop the backlog growing while preserving the input rate.','Compare records received per second with records committed per second.',
'Storage cannot keep up','Input packets missing','Batch database writes at 55k/s','Increase queue size only',
(i,b)=>{const capacity=b?42000:55000,stored=Math.min(capacity,50000)*(i+1),n=50000*(i+1);return sample({'Received':n,'Committed':stored,'Waiting':n-stored},n===stored,n-stored)});
lesson('test','Automated verification','A count can pass even if a system assigns an alarm to the wrong aircraft. Compare identities against an independent expected result.',
'Each test vector contains one fault. A useful check must reject a deliberate swap even though the alarm count remains one.',
'Run the altered output through the check. Make the test catch the defect.','A test that passes on a known bad result needs a stronger assertion.',
'Only totals are checked','Too many alarms','Assert the expected vehicle ID','Count the alarms again',
(i,b)=>{const expected=i+1,reported=i+2,detected=!b&&expected!==reported;return sample({'Expected ID':expected,'Reported ID':reported,'Alarm counts':'1 / 1','Test result':detected?'Swap caught':'Pass'},detected,Number(detected))});
lesson('endurance','Evidence and recovery','A heartbeat marks progress. Only complete, audited groups contribute to the endurance total. A restarted session does not establish continuous uptime.',
'The recorded sessions contributed 54,970, 451 and 30,979 cycles. A complete cycle has four packets. This exercise models an auditor incorrectly including an unconfirmed tail.',
'Match the claimed cycles to the audited packet count. Keep the original evidence intact.','Divide the packet count by four and compare it with the count being claimed.',
'Unconfirmed ticks included','Duplicate session counted twice','Count verified groups only','Include all heartbeat ticks',
(i,b)=>{const confirmed=[54970,55421,86400][Math.min(i,2)],count=confirmed+(b?9:0);return sample({'Claimed cycles':count,'Audited packets':confirmed*4,'Difference':(count-confirmed)+' cycles'},count===confirmed,count-confirmed)});
lesson('access','Read-only fleet monitoring','An open connection does not prove that the producer is advancing. Check the source, commit age and sequence before interpreting alarms.',
'This synthetic observer expects a new committed sample each second. The lab marks a feed stale after three seconds. Never use a credential to troubleshoot a frozen sample.',
'Check whether the observer is seeing fresh commits. Restore the producer without expanding permissions.','A heartbeat confirms a connection. Look at the sequence number across samples.',
'Producer stopped committing','Observer needs write access','Restart the simulated producer','Grant write permissions',
(i,b)=>sample({'Heartbeat':'Connected','Sequence':b?41:42+i,'Commit age':(b?4+i:0)+' s','Source':'Synthetic observer'},!b,b?4+i:0));
lesson('thermal','Thermal protection','A single sensor can disagree with its neighbors while remaining below a protection threshold. Separate disagreement from an absolute limit before changing an alarm.',
'This exercise uses 32 °C peers, an alarm above 12 °C difference and a 55 °C protection threshold. The values are mission choices.',
'Identify the isolated offset and check the sensor against a reference before returning it to service.','Does the suspect reading cross the absolute limit, or only disagree with its peers?',
'Isolated sensor bias','All vehicles overheating','Calibrate against the reference','Disable the thermal limit',
(i,b)=>{const temp=32+i%2+(b?18:0);return sample({'Peer median':'32 °C','Sensor':temp+' °C','Protection':temp>=55?'Active':'Clear','Difference':temp-32+' °C'},temp-32<=12,temp)});


// One local trainer per document. No telemetry writes, command dispatch or network access.
const el=(tag,text,cls)=>{
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(cls)n.className=cls;
  return n;
};
function button(label,fn,cls){
  const n=el('button',label,cls);
  n.type='button';n.addEventListener('click',fn);
  return n;
}
const root=document.querySelector('[data-training-page]');
const page=root?.dataset.trainingPage || document.currentScript?.dataset.orbit || document.body.dataset.orbit;
if(!Object.hasOwn(views,page)||window.orbitTrainer)return;
const standard=!!root;
const control=el('dialog',undefined,'ot ot-lab');
control.setAttribute('aria-label','Engineering training');
document.body.append(control);
let surface=page,mode='engineering',id=defaults[page],step=0,tick=0,running,invoker,cleanup,round=0;
let pass=false,diagnosed=false,repaired=false,seen=false,assisted=false;
const key=()=>['orbit-training-v2',surface,mode,mode==='tour'?'':id].join(':');
function save(done=false){
  try{localStorage.setItem(key(),JSON.stringify({step,tick,pass,diagnosed,repaired,seen,assisted,done,round}))}catch{/* Optional storage */}
}
function record(){
  try{
    const v=JSON.parse(localStorage.getItem(key()));
    if(v && Number.isInteger(v.step)&&v.step>=0&&v.step<(mode==='tour'?views[surface].length:4)
      &&Number.isInteger(v.tick)&&v.tick>=0&&v.tick<=5)return v;
  }catch{/* Private browsing */}
}
function stop(){clearInterval(running);running=undefined}
function exit(){
  stop();cleanup?.();cleanup=null;
  if(control.open)control.close();
  if(invoker?.isConnected)invoker.focus({preventScroll:true});
}
control.addEventListener('cancel',e=>{e.preventDefault();exit()});
function begin(resume=false){
  const r=resume?record():null;
  step=r?.step||0;tick=r?.tick||0;
  pass=r?.pass===true;diagnosed=r?.diagnosed===true;repaired=r?.repaired===true;
  seen=r?.seen===true;assisted=r?.assisted===true;
  round=r?.round??Math.floor(Math.random()*2);
  if(mode==='tour'){control.close();tour()}else render();
}
function menu(){
  stop();control.replaceChildren();
  const top=el('div',undefined,'ot-row');
  top.append(el('small','ORBIT / Training'),button('Exit',exit));
  control.append(top,el('h2','Choose a learning mode'));
  const list=el('div',undefined,'ot-modes');
  function option(value,label,description){
    const b=button(label,()=>{mode=value;menu()});
    b.append(el('small',description));b.setAttribute('aria-pressed',String(mode===value));list.append(b);
  }
  option('tour','Guided Tour','Find the controls on this page.');
  option('engineering','Engineering Walkthrough','Compare a baseline with a fault.');
  option('practice','Practical Exercise','Diagnose, correct and verify a fault.');
  control.append(list);
  if(mode!=='tour'){
    const label=el('label','Engineering topic');
    const select=el('select');
    Object.values(lessons).forEach((l,i)=>select.add(new Option(String(i+1).padStart(2,'0')+' / '+l.title,l.id)));
    select.value=id;
    select.onchange=()=>{id=select.value;menu();control.querySelector('select').focus()};
    label.append(select);
    control.append(label,el('p','Isolated synthetic models. The lab never sends commands to your console. Progress stays in this browser.'));
  }
  const stored=record();
  const row=el('div',undefined,'ot-row');
  if(stored&&!stored.done)row.append(button('Resume step '+(stored.step+1),()=>begin(true),'ot-primary'));
  row.append(button(stored?'Restart':'Start',()=>begin(),stored&&!stored.done?'':'ot-primary'));
  if(stored?.done)row.append(el('small',stored.assisted?'Completed with hints':'Completed'));
  control.append(row);
  if(!control.open)control.showModal();
  control.scrollTop=0;
  control.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
function launch(kind,which,from){
  exit();
  surface=which;invoker=from;mode=kind;
  id=defaults[surface];
  if(surface==='lab'){
    const i=Number(document.querySelector('#tabs .active')?.dataset.tab);
    id=['orbit','rtos','decode','frames','network','cfdp','scope','test','endurance'][i]||id;
  }
  if(surface==='flight')id=({Radio:'link',Packets:'packet',Telemetry:'fdir'})[document.querySelector('#tabs .on')?.textContent]||id;
  if(kind==='tour'&&(!record()||record()?.done))begin();else menu();
}
function tour(){
  const stages=views[surface];
  const host=surface==='systems'?document.querySelector('dialog[open]'):document.body;
  const dock=el('aside',undefined,'ot ot-coach ob-coach');
  dock.setAttribute('aria-label','Page walkthrough');dock.tabIndex=-1;
  const spacer=el('div');
  const shade=el('div',undefined,'ot-mask');shade.setAttribute('aria-hidden','true');
  const container=standard?document.querySelector('.ob'):host;
  container.append(spacer,shade,dock);
  const startY=window.scrollY;
  const originalTab=host.querySelector('#tabs .active,#tabs .on,#info [data-section].on');
  const restore=originalTab?.dataset.tab!==undefined?'#tabs [data-tab="'+originalTab.dataset.tab+'"]':
    originalTab?.dataset.section?'#info [data-section="'+originalTab.dataset.section+'"]':null;
  let marked,temporary,activation=false,raf;
  function clear(){
    marked?.removeAttribute('data-highlight');
    if(temporary)marked?.removeAttribute('tabindex');
    marked=undefined;temporary=false;
  }
  function place(center=false){
    const [selector,,hint,action,...alternatives]=stages[step];
    let target,description;
    for(const [query,copy] of [[selector,hint],...alternatives]){
      const item=host.querySelector(query);
      if(!item || !item.getClientRects().length)continue;
      const box=item.getBoundingClientRect();
      if(box.width<=0||box.height<=0||getComputedStyle(item).visibility!=='visible')continue;
      target=item;description=copy;break;
    }
    const explanation=dock.querySelector('p');
    if(explanation.textContent!==(description||hint))explanation.textContent=description||hint;
    if(!target){
      clear();shade.hidden=true;
      dock.querySelector('.ot-unavailable').hidden=false;
      return;
    }
    dock.querySelector('.ot-unavailable').hidden=true;
    if(action==='tab'&&!activation){
      activation=true;
      if(!target.matches('.active,.on'))target.click();
      return place(true);
    }
    if(target!==marked){
      if(!marked||!marked.isConnected)center=true;
      clear();marked=target;
      marked.dataset.highlight="true";
      temporary=!marked.hasAttribute('tabindex')&&marked.tabIndex<0;
      if(temporary)marked.tabIndex=-1;
    }
    const h=dock.getBoundingClientRect().height;
    const top=document.querySelector('.ob-head')?.getBoundingClientRect().bottom||0;
    spacer.style.height=(h+80)+'px';
    if(center){
      marked.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      const rect=marked.getBoundingClientRect();
      const dy=rect.top-top-Math.max(14,(innerHeight-h-top-rect.height)/2);
      (host===document.body?window:host).scrollBy({top:dy,behavior:'instant'});
    }
    const r=marked.getBoundingClientRect();
    shade.hidden=false;
    Object.assign(shade.style,{left:(r.left-5)+'px',top:(r.top-5)+'px',width:(r.width+10)+'px',height:(r.height+10)+'px'});
  }
  function refresh(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>place())}
  const observe=new MutationObserver(refresh);
  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();exit()}};
  const resized=()=>place(true);
  function draw(){
    activation=false;clear();save();
    const [,title,hint]=stages[step];
    const copy=el('div');copy.setAttribute('aria-live','polite');
    const missing=el('small','This control needs a loaded session. Load a saved run or continue to the next step.','ot-unavailable');
    missing.hidden=true;
    copy.append(el('small','Step '+(step+1)+' of '+stages.length),el('strong',title),el('p',hint),missing);
    const actions=el('div',undefined,'ot-row');
    const back=button('Back',()=>{step--;draw()});back.disabled=!step;
    const next=button(step+1===stages.length?'Done':'Next →',()=>{
      if(step+1===stages.length){save(true);exit();return}
      step++;draw();
    },'ot-primary');
    actions.append(back,next,button('Restart',()=>{step=0;draw()}),button('Exit',exit));
    dock.replaceChildren(copy,actions);dock.scrollTop=0;dock.focus({preventScroll:true});
    place(true);
  }
  dock.addEventListener('keydown',e=>{if(e.key==='Tab'&&e.target===dock&&marked&&!e.shiftKey){e.preventDefault();marked.focus({preventScroll:true})}});
  function returnToSteps(e){if(e.key==='Tab'&&e.target===marked&&!e.shiftKey){e.preventDefault();dock.querySelector('button:not(:disabled)').focus()}}
  window.addEventListener('keydown',returnToSteps);
  window.addEventListener('keydown',onKey,true);
  window.addEventListener('resize',resized);
  document.addEventListener('scroll',refresh,true);
  observe.observe(standard?document.querySelector('main.ob-main'):host,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});
  const end=()=>exit();
  if(host!==document.body)host.addEventListener('close',end,{once:true});
  cleanup=()=>{
    observe.disconnect();cancelAnimationFrame(raf);clear();dock.remove();shade.remove();spacer.remove();
    host.removeEventListener('close',end);
    window.removeEventListener('keydown',returnToSteps);
    window.removeEventListener('keydown',onKey,true);
    window.removeEventListener('resize',resized);
    document.removeEventListener('scroll',refresh,true);
    const prior=restore?host.querySelector(restore):originalTab;
    if(prior?.isConnected&&!prior.matches('.active,.on'))prior.click();
    window.scrollTo({top:startY,behavior:'instant'});
  };
  draw();
}


// A transfer question uses different inputs from the trace. Check only the requested quantity.
const checks = {
 orbit:["The array makes 28 W. The bus needs 36 W. How many watts must you shed to break even?",36-28,"Compare demand with generation."],
 packet:["The length word is 00 09. Including the six-byte header, how many bytes must be present?",6+9+1,"The length word stores one less than the data length."],
 decode:["The bytes are FF 9C, signed big-endian hundredths of a degree. Enter the temperature in °C.",((0xff9c<<16)>>16)/100,"For a signed 16-bit field, subtract 65,536 if the top bit is set. Then apply the scale."],
 frames:["The last count was 254. You now receive 1 on the same 8-bit channel. How many frames were skipped?",(1-254-1+256)%256,"Write the intervening numbers through the wrap to zero."],
 linux:["A sender uses source port 52002 and sends to 127.0.0.1:47003. Which local UDP port should the receiving process bind?",47003,"Look at the destination from the sender’s point of view."],
 capture:["There are 18 requests to port 47001 and 15 replies from it. How many packets should udp.dstport == 47001 display?",18,"Count packets in the selected direction only."],
 network:["At 60 groups/s and a 150 ms round trip, what is the smallest whole window that meets demand in this delay-only model?",Math.ceil(60*150/1000),"Convert milliseconds to seconds, then multiply by the arrival rate."],
 cfdp:["A file has 128-byte segments at offsets 0, 128 and 384. Which starting offset is missing?",128+128,"Add the segment length to the start of the last contiguous block."],
 rtos:["A task waits 6 ms and runs for 2 ms. By how many milliseconds does it miss a 5 ms deadline?",6+2-5,"Include time spent blocked."],
 embedded:["Readings are 3100 mV, missing, 3150 mV, duplicate, 3090 mV. At which sample, counting from one, does the third fresh low arrive?",[3100,null,3150,null,3090].findIndex((_,i,a)=>a.slice(0,i+1).filter(v=>v!==null&&v<3300).length===3)+1,"Only count new measurements. Gaps do not erase earlier low evidence."],
 scope:["Two successive rising crossings are 20 ms apart. What is the frequency in Hz?",1000/20,"One second contains 1,000 ms."],
 dsp:["At 128 samples/s, where does a 95 Hz sine appear in the single-sided spectrum, in Hz?",128-95,"Fold the frequency around half the sampling rate."],
 link:["Available SNR is 7 dB. The selected mode needs 10 dB. Enter the signed margin in dB.",7-10,"Subtract the requirement from what is available."],
 fdir:["At second 19 the latest accepted packet is from second 15. What is its age in seconds?",19-15,"Use the last accepted timestamp, even if later packets arrived damaged."],
 clock:["After losing lock, three usable probes have arrived. How many more are required by this five-probe model?",5-3,"The pre-outage observations expired."],
 navigation:["With a constant 0.6 m/s velocity bias and no corrections for 25 s, how far does the estimate drift in meters?",0.6*25,"Integrate a constant speed difference over time."],
 queue:["A writer accepts 12,000 records/s and commits 9,000/s for four seconds. Starting empty, how many records are waiting?",(12000-9000)*4,"Multiply the rate difference by time."],
 test:["Expected flags are Air 01 and 03. Reported flags are Air 02 and 03. How many individual aircraft have the wrong classification?",[1,2,3].filter(n=>[1,3].includes(n)!==[2,3].includes(n)).length,"Count both false alarms and missed alarms."],
 endurance:["An intact archive contains 1,600 validated packets, four per complete cycle. How many complete cycles can it support?",1600/4,"Count complete groups only."],
 access:["The current second is 26. The newest committed state is from second 17. What commit age should the observer show in seconds?",26-17,"Ignore the timestamp on the connection heartbeat."],
 thermal:["The suspect sensor reports 49 °C, while its peers center on 32 °C. How many degrees above the median is it?",49-32,"Compare the sensor with the fleet reference."]
};
function render(){
  stop();save();
  const l=lessons[id],practice=mode==='practice', titles=practice?
    ['Collect evidence','Choose a diagnosis','Apply a correction','Verify the rerun']:
    ['Establish a baseline','Introduce the fault','Recover the system','Verify the result'];
  const fault=step===3?false:practice||step>0;
  const top=el('div',undefined,'ot-row');
  top.append(el('small',(practice?'Practice':'Engineering')+' / Step '+(step+1)+' of 4'),button('Exit',exit));
  const heading=el('h2',l.title);heading.tabIndex=-1;
  const lesson=el('div',undefined,'ot-instructions');
  lesson.append(el('strong',titles[step]),el('p',step===3?'Compare the same sample before and after the correction. Check the acceptance condition before finishing.':
    step===2?'Choose the smallest change that addresses the cause. You will rerun the model to check it.':
    step===1?l.task:practice?'Inspect the trace before choosing a diagnosis. '+l.task:l.why+' '+l.normal));
  const bench=el('div',undefined,'ot-instrument');
  const stamp=el('small'),measurements=el('dl'),chart=el('div',undefined,'ot-chart');
  const label=el('small');
  bench.append(stamp,measurements,chart,label);
  const controls=el('div',undefined,'ot-row');
  const question=el('div',undefined,'ot-question');
  const status=el('p');status.setAttribute('role','status');
  const nav=el('div',undefined,'ot-row ot-nav');
  const back=button('Back',()=>{step--;tick=step===0?5:tick;render()});
  back.disabled=!step;
  const next=button(step===3?'Finish':'Next →',()=>{
    if(step===3){
      save(true);stop();
      control.replaceChildren(el('small','Exercise complete · '+(assisted?'Hints used':'No hints opened')),el('h2',l.title),el('p',l.normal),
        el('strong','Explain it back'),el('p','Which measurement ruled out the other diagnosis? What would you check after the fix?'),
        button('Restart',()=>begin()),button('Choose another lesson',menu),button('Exit',exit));
      control.querySelector('button').focus();return;
    }
    step++;tick=step===3?0:5;render();
  },'ot-primary');
  nav.append(back,next,button('Restart',()=>begin()),button('Topics',menu));
  const play=button('Run samples',()=>{
    if(running){pause();return}
    if(tick===5)tick=0;
    paint();play.textContent='Pause';
    running=setInterval(()=>{tick++;paint();if(tick>=5)pause()},700);
  });
  function pause(){stop();play.textContent='Run samples'}
  const advance=button('Step sample',()=>{pause();tick++;paint()});
  const reset=button('Reset samples',()=>{pause();tick=0;if(step===0)seen=false;if(step===3)pass=false;status.textContent='';paint()});
  controls.append(play,advance,reset);
  function paint(){
    const current=l.model(tick,fault);
    const reference=l.model(tick,!fault);
    if(step===0&&tick===5)seen=true;
    stamp.textContent='Synthetic · '+(step===3?'Rerun':fault?'Incident':'Reference')+' · sample '+(tick+1)+' / 6';
    measurements.replaceChildren();
    for(const [name,val] of Object.entries(current.fields)){
      const row=el('div');
      const diff=val!==reference.fields[name];
      if(diff&&step!==0)row.className='ot-change';
      row.append(el('dt',name),el('dd',String(val)));
      if(step===3&&diff)row.append(el('small','Before · '+reference.fields[name]));
      measurements.append(row);
    }
    const series=Array.isArray(current.trace)?current.trace:Array.from({length:tick+1},(_,i)=>l.model(i,fault).trace);
    const lo=Math.min(0,...series),hi=Math.max(...series,0);
    const scale=Math.max(1e-9,hi-lo);
    chart.replaceChildren();
    for(const n of series){
      const bar=el('i');
      const start=100*(Math.min(0,n)-lo)/scale;
      bar.style.bottom=start+'%';
      bar.style.height=Math.max(.5,100*Math.abs(n)/scale)+'%';
      chart.append(bar);
    }
    label.textContent=id==='scope'?'Voltage · time → · −1 to +1 V':id==='dsp'?'Magnitude · 1 Hz per bin · frequency →':
      Object.keys(current.fields).at(-1)+' · history through sample '+(tick+1);
    if(!Array.isArray(current.trace)){
      const names={embedded:'Low count',capture:'Displayed packets',linux:'Received',network:'Queue depth',cfdp:'Covered bytes',clock:'Usable probes',test:'Swap caught (1 = yes)',fdir:'Displayed voltage',access:'Commit age',endurance:'Unconfirmed cycles',packet:'Captured bytes',rtos:'Completion time',navigation:'Position error',thermal:'Deviation',queue:'Waiting records'};
      label.textContent=(names[id]||Object.keys(current.fields).at(-1))+' · '+series.map(n=>Number(n.toFixed(2))).join(' / ');
    }
    advance.disabled=tick===5;
    if(step===3&&tick===5){
      pass=current.ok && !reference.ok;
      status.textContent=pass?'Verified. The rerun meets the check that failed in the incident. '+(id==='fdir'?'The reading is fresh, but the battery is low. Check protection next.':l.clue):'The rerun still fails. Inspect the evidence again.';
    }
    const transfer=question.querySelector('.ot-transfer');
    if(transfer){
      transfer.hidden=!pass;
      if(!pass)solved=false;
    }
    next.disabled=![seen,diagnosed,repaired,pass&&(!practice||solved)][step];
    save();
  }
  if(step===0||step===3)question.append(el('p','Run or step through six samples to unlock '+(step===0?'Next.':'Finish.')));
  else {
    const answers=step===1?[l.cause,l.other]:[l.fix,l.wrong];
    const choices=el('div',undefined,'ot-choices');
    const order=(round+step)%2?[1,0]:[0,1];
    function select(n){
      const correct=n===0;
      if(step===1){diagnosed=correct;repaired=false}else repaired=correct;
      pass=false;
      status.textContent=correct?(step===1?'That explains the evidence. Choose a recovery action next.':'Correction selected. Run the same six samples again on the next step.'):'That leaves a symptom unexplained. Compare the readings and try again.';
      for(const b of choices.children)b.setAttribute('aria-pressed',String(b.textContent===answers[n]));
      paint();
    }
    for(const n of order){
      const b=button(answers[n],()=>select(n));
      b.setAttribute('aria-pressed',String(n===0&&(step===1?diagnosed:repaired)));
      choices.append(b);
    }
    question.append(choices);
    const hint=el('details');
    hint.append(el('summary','Hint'),el('p',l.clue));
    hint.ontoggle=()=>{if(hint.open){assisted=true;save()}};
    question.append(hint);
  }
  let solved=false;
  if(step===3&&practice){
    const [prompt,expected,hint]=checks[id];
    const task=el('div',undefined,'ot-transfer');
    task.hidden=true;
    const entry=el('input');
    entry.type='text';entry.autocomplete='off';entry.maxLength=16;
    entry.setAttribute('aria-label','Your numeric answer');
    entry.placeholder='Number only';
    const label=el('label',prompt);label.append(entry);
    const help=el('details');help.append(el('summary','Hint'),el('p',hint));
    help.ontoggle=()=>{if(help.open){assisted=true;save()}};
    const check=button('Check answer',()=>{
      const raw=entry.value.trim().replace('−','-');
      solved=/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw)&&Number(raw)===expected;
      entry.setAttribute('aria-invalid',String(!solved));
      next.disabled=!pass||!solved;
      status.textContent=solved?'Correct. You applied the same rule to a different input.':'Check the units and try again. A hint is available.';
    });
    entry.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check.click()}};
    entry.oninput=()=>{solved=false;next.disabled=true};
    task.append(el('small','New input · independent check'),label,check,help);
    question.append(task);
  }
  control.replaceChildren(top,heading,lesson,bench,controls,question,status,nav);
  if(!control.open)control.showModal();
  control.scrollTop=0;heading.focus({preventScroll:true});paint();
}
const opener=(where)=>{
  const btn=button('Training',()=>launch('engineering',where,btn),'ot-open');
  btn.setAttribute('aria-haspopup','dialog');return btn;
};
window.orbitTrainer={launch};
if(!standard){
  const launchButton=opener(page);
  document.body.append(launchButton);
  if(page==='flight'){
    const systems=document.getElementById('info');
    if(systems)new MutationObserver(()=>{
      if(systems.querySelector('[data-section]')&&!systems.querySelector('.ot-open'))systems.prepend(opener('systems'));
    }).observe(systems,{childList:true});
  }
}


})();
