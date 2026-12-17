const STOPS=["Tilagor","Naiorpul","Kumarpara","Chouhatta","Rikabi Bazar","Madina Market","Subid Bazar","Shahi Eidgah","Humayun Chattar","Shibgonj"];
const BASE={Tilagor:5,Naiorpul:7,Kumarpara:3,Chouhatta:0,"Rikabi Bazar":4,"Madina Market":3,"Subid Bazar":2,"Shahi Eidgah":2,"Humayun Chattar":1,"Shibgonj":2};
const ROUTES=["Campus → Rikabi Bazar","Campus → Subid Bazar","Campus → Humayun Chattar","Campus → Madina Market","Campus → Shahi Eidgah"];
const TIMES=["8:05 AM","8:10 AM","11:05 AM","3:10 PM","4:40 PM","6:05 PM"];
const IDS={"251-115-083":"Mahjabin Jahan Anika","242-115-312":"Sadia Khatun Mim","251-115-066":"Shanjida Akther"};
const PAIR={A:"B",B:"A",C:"D",D:"C"};

const TABS={
  g:[["landing","Home"],["login","Log in"]],
  p:[["book","Book a Seat"],["ticket","My Ticket"],["gps","Live GPS & Map"],["drivers","Drivers"],["notices","Notices"],["contact","Connect with Us"],["chat","Group Chat"]],
  d:[["dash","Driver Dashboard"],["gps","Live GPS & Map"]],
  a:[["adash","Dashboard"],["anotice","Notices"],["reports","Reports"],["asettings","Schedule Settings"]]
};
const START={g:"landing",p:"book",d:"dash",a:"adash"};
const RN={g:"Home",p:"Passenger",d:"Driver",a:"Admin"};

const GPS_BUSES={
  "MU-01":{route:"Sreerampur Bypass → Surma Gate → Campus",stops:["Sreerampur Bypass","Surma Gate","Tilagor","Campus"],idx:1,eta:"7 min",ping:"Just now"},
  "MU-02":{route:"Madina Market → Rikabi Bazar → Chouhatta → Campus",stops:["Madina Market","Rikabi Bazar","Chouhatta","Kumarpara","Shahi Eidgah","Campus"],idx:2,eta:"9 min",ping:"Just now"},
  "MU-03":{route:"Campus → Kumarpara → Shahi Eidgah → Rikabi Bazar",stops:["Campus","Tilagor","Shahi Eidgah","Kumarpara","Rikabi Bazar"],idx:1,eta:"6 min",ping:"Just now"},
  "MU-04":{route:"Pathantula → Subid Bazar → Ambarkhana → Campus",stops:["Pathantula","Subid Bazar","Ambarkhana","Shahi Eidgah","Campus"],idx:2,eta:"5 min",ping:"Just now"},
  "MU-05":{route:"Campus → Tilagor → Naiorpul → Chouhatta → Rikabi Bazar",stops:["Campus","Tilagor","Naiorpul","Kumarpara","Chouhatta","Rikabi Bazar"],idx:1,eta:"8 min",ping:"Just now"},
  "MU-06":{route:"Humayun Chattar → Naiorpul → Shibgonj → Campus",stops:["Humayun Chattar","Naiorpul","Shibgonj","Tilagor","Campus"],idx:1,eta:"10 min",ping:"Just now"},
  "MU-07":{route:"Subid Bazar → Ambarkhana → Shahi Eidgah → Campus",stops:["Subid Bazar","Ambarkhana","Shahi Eidgah","Tilagor","Campus"],idx:2,eta:"6 min",ping:"Just now"}
};

const S={
  role:"g",tab:"landing",next:null,
  cfg:{date:"2026-11-22",days:[0,1,2,3,4]},
  user:null,otp:null,pend:null,
  seat:null,drop:"Tilagor",friend:"",route:ROUTES[0],time:TIMES[3],
  bookings:[],done:[],
  gpsBus:"MU-05",gpsAuto:false,gpsTimer:null,
  draftImg:null,draftImgName:"",
  taken:["3A","3B","4A","4C","5D","6A","6B","7C","8D","9A","11B","12C","14A","15D"],
  notices:[
    {t:"Schedule",h:"New bus schedule from 22 November",b:"Regular classes run Sunday to Thursday. Check the bus schedule section for main, 11 AM, and short trips.",img:null},
    {t:"Lost & Found",h:"প্রাপ্তি বিজ্ঞপ্তি — আইডি কার্ড (ID: 231-115-006)",b:"B.Sc. (Hons) in CSE - 58th Batch, Blood Group: A+ve. রেজিস্ট্রার অফিস থেকে সংগ্রহ করার জন্য অনুরোধ করা হলো।",img:null},
    {t:"Lost & Found",h:"প্রাপ্তি বিজ্ঞপ্তি — ব্যাগ (হুমায়ুন চত্বরগামী বাস)",b:"হুমায়ুন চত্বরগামী ৩টার বাসে একটি ব্যাগ পাওয়া গেছে।",img:null},
    {t:"General",h:"No parking on the open ground",b:"Please do not park vehicles on the open ground near the main building.",img:null}
  ],
  buses:[
    {id:"MU-01",driver:"সজিব",route:"Sreerampur bypass, Surma Gate (trial)",tel:"01700-000001",on:true},
    {id:"MU-02",driver:"নয়ন",route:"Rikabi Bazar, Chouhatta, Kumarpara (teachers’ service)",tel:"01700-000002",on:true},
    {id:"MU-03",driver:"সুজন",route:"Rikabi Bazar, Kumarpara, Shahi Eidgah",tel:"01700-000003",on:true},
    {id:"MU-04",driver:"শাহাদত",route:"Pathantula, Subid Bazar, Ambarkhana",tel:"01700-000004",on:true},
    {id:"MU-05",driver:"মনির",route:"Rikabi Bazar, Chouhatta, Naiorpul",tel:"01700-000005",on:true},
    {id:"MU-06",driver:"মিন্টু",route:"Humayun Chattar, Naiorpul, Shibganj",tel:"01700-000006",on:true},
    {id:"MU-07",driver:"ফিরোজ",route:"Subid Bazar, Ambarkhana, Shahi Eidgah",tel:"01700-000007",on:true}
  ]
};

const BN={"MU-01":["০১","১১-০০১০"],"MU-02":["০২","১১-০০১৮"],"MU-03":["০৩","১১-০৯০০"],"MU-04":["০৪","১১-০৯৪৪"],"MU-05":["০৫","১১-০৯৬৭"],"MU-06":["০৬","১১-১০৫৪"],"MU-07":["০৭","১১-১০৫৫"]};
const bn=k=>BN[k]||["—","বিআরটিসি"];

const R=[];
const j=(...a)=>a.join(", "),MM="মদিনা মার্কেট",RB="রিকাবিবাজার",CH="চৌহাট্টা",KP="কুমারপাড়া",NP="নাইওরপুল",SE="শাহী ঈদগাহ",TL="টিলাগড়, ক্যাম্পাস",SB="সুবিদ বাজার",AM="আম্বরখানা",HC="হুমায়ুন চত্বর",SG="শিবগঞ্জ",PT="পাঠানটুলা",KJ="কাজিবাজার",TM="তেমুখি",SP="শ্রীরামপুর বাই পাস, সুরমা গেইট বাইপাস, ক্যাম্পাস (পরীক্ষামূলক)",m8="সকাল ৮-১০",m11="সকাল ১১-০০",e3="বিকাল ৩-১০",e6="বিকাল ৬-০৫",d="—",St="Students",TR="Students · trial",TP="Students · temporary",TN="Teachers’ service";
const RS="ক্যাম্পাস-টিলাগড়-শাহী ঈদগাহ-কুমারপাড়া-রিকাবিবাজার-ক্যাম্পাস (সম্পূর্ণ অস্থায়ী)",SH="ক্যাম্পাস-শাহী ঈদগাহ-ক্যাম্পাস (সম্পূর্ণ অস্থায়ী)",TS="ক্যাম্পাস-টিলাগড়-ক্যাম্পাস (শাটল, সম্পূর্ণ অস্থায়ী)";
R.push(
  ["MU-02",j(MM,"সুবিদবাজার",RB,CH,KP,SE,TL),m8,d,TN,"reg"],
  ["MU-03",j("রিকাবি বাজার",KP,SE,TL),m8,e3,St,"reg"],
  ["MU-05",j(RB,CH,KP,NP,TL),m8,e3,St,"reg"],
  ["MU-07",j(SB,AM,SE,TL),m8,e6,St,"reg"],
  ["MU-04",j(PT,SB,AM,SE,TL),m8,e3,St,"reg"],
  ["MU-06",SP,"সকাল ৮-৩০",d,TR,"reg"],
  ["MU-01",SP,d,e6,TR,"reg"],
  ["BRTC",j(TM,MM,SB,AM,SE,TL),"সকাল ৮-০৫",e6,St,"reg"],
  ["BRTC",j(KJ,RB,CH,KP,NP,TL),m8,e3,St,"reg"],
  ["BRTC",j(RB,SB,AM,SE,TL),m8,e3,St,"reg"],
  ["BRTC",j(RB,CH,KP,NP,TL),m8,d,St,"reg"],
  ["BRTC",j(MM,SB,AM,SE,TL),m8,e3,St,"reg"],
  ["BRTC",j(RB,SB,AM,SE,TL),d,e6,St,"reg"],
  ["BRTC",j(HC,NP,SG,TL),"সকাল ৮-১৫",e6,St,"reg"],
  ["BRTC",j(KJ,RB,CH,KP,NP,TL),m11,e6,St,"mid"],
  ["BRTC",j(MM,SB,AM,SE,TL),m11,e6,St,"mid"],
  ["MU-07",j(TM,MM,SB,AM,SE,TL),m11,e3,St,"mid"],
  ["MU-04",j(PT,SB,AM,SE,TL),m11,e6,St,"mid"],
  ["MU-03",j(RB,SB,AM,SE,TL),m11,d,"Students · standby driver","mid"],
  ["MU-03",j(RB,CH,KP,NP,TL),d,e6,St,"mid"],
  ["MU-05",j(RB,CH,KP,NP,TL),m11,e6,St,"mid"],
  ["MU-02",j(RB,CH,KP,SE,TL),m11,d,St,"mid"],
  ["MU-06",j(HC,NP,SG,TL),"সকাল ১১-০৫",e3,St,"mid"],
  ["MU-01",j("রোজভিউ",NP,SG,TL),"সকাল ১১-০৫",e3,St,"mid"],
  ["BRTC","ক্যাম্পাস, টিলাগড়, শাহী ঈদগাহ, আম্বরখানা, সুবিদবাজার, রিকাবিবাজার (সম্পূর্ণ অস্থায়ী)",d,"বিকাল ৪-৪০",TP,"svc"],
  ["MU-05",RS,"দুপুর ১২-৫০","দুপুর ১২-১৫",TP,"svc"],
  ["MU-03",RS,"দুপুর ১২-৫০","দুপুর ১২-১৫",TP,"svc"],
  ["MU-06",RS,"দুপুর ১-৪০","দুপুর ১-১০",TP,"svc"],
  ["MU-07",SH,"দুপুর ১-৫২","দুপুর ১-২৪",TP,"svc"],
  ["MU-04",SH,"দুপুর ১-৫২","দুপুর ১-২৪",TP,"svc"],
  ["MU-01",TS,"সকাল ৯-৪০","সকাল ৯-১৮",TP,"svc"],
  ["MU-02",TS,d,"দুপুর ১২-০০",TP,"svc"],
  ["MU-01",TS,"দুপুর ১২-৩৫","দুপুর ১২-১০",TP,"svc"],
  ["MU-02",TS,"দুপুর ১-২৫","দুপুর ১-০০",TP,"svc"],
  ["MU-02",TS,d,e3,TP,"svc"],
  ["MU-02",TS,d,"বিকাল ৪-৪০",TP,"svc"],
  ["MU-01",TS,d,"বিকাল ৪-৪০",TP,"svc"]
);

const DN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
window.RN = window.RN || { g: "Overview", p: "Passenger", d: "Driver", a: "Admin" };
window.START = window.START || { g: "landing", p: "book", d: "dash", a: "adash" };
window.TABS = window.TABS || {
  g: [["landing", "Home"], ["login", "Log in"]],
  p: [["book", "Book Seat"], ["ticket", "Ticket"], ["gps", "GPS"], ["drivers", "Drivers"], ["notices", "Notices"]],
  d: [["dash", "Manifest"], ["gps", "GPS"]],
  a: [["adash", "Fleet"], ["anotice", "Notices"], ["reports", "Reports"], ["asettings", "Schedule"]]
};
window.ROUTES = window.ROUTES || ["Campus <-> Zindabazar", "Campus <-> Rikabi Bazar", "Campus <-> Amberkhana"];
window.TIMES = window.TIMES || ["08:00 AM", "01:30 PM", "03:10 PM"];
window.PAIR = window.PAIR || { A: "B", B: "A", C: "D", D: "C" };
window.BASE = window.BASE || {
  "Campus Gate": 6,
  "Subidbazar": 8,
  "Amberkhana": 7,
  "Zindabazar": 10,
  "Bandarbazar": 4,
  "Rikabi Bazar": 3
};
window.BN = window.BN || {
  "MU-01": ["01", "Sylhet-Ga-11-0001"],
  "MU-02": ["02", "Sylhet-Ga-11-0002"],
  "MU-03": ["03", "Sylhet-Ga-11-0003"],
  "MU-05": ["05", "Sylhet-Ga-11-0005"]
};
window.bn = window.bn || ((id) => window.BN[id] || [String(id || ""), "—"]);
window.R = window.R || [
  ["MU-01", "Campus -> Subidbazar -> Zindabazar", "07:45 AM", "08:00 AM", "Students", "reg"],
  ["MU-02", "Campus -> Amberkhana -> Rikabi Bazar", "01:15 PM", "01:30 PM", "Teachers & Students", "mid"],
  ["MU-03", "Campus -> Bandarbazar -> Zindabazar", "03:00 PM", "03:10 PM", "Students", "svc"]
];
window.DN = window.DN || ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
window.GPS_BUSES = window.GPS_BUSES || {
  "MU-05": {
    route: "Campus <-> Zindabazar",
    stops: typeof STOPS !== "undefined" ? STOPS : ["Campus Gate", "Subidbazar", "Amberkhana", "Zindabazar"],
    idx: 0,
    eta: "9 min",
    ping: "Active"
  }
};
window.S = window.S || {
  role: "g",
  tab: "landing",
  user: null,
  pend: null,
  otp: null,
  next: null,
  seat: null,
  selectedSeats: [],
  friend: "",
  drop: (typeof STOPS !== "undefined" && STOPS[0]) || "Campus Gate",
  route: window.ROUTES[0],
  time: window.TIMES[0],
  taken: ["1A", "1B", "3C"],
  bookings: [],
  done: [],
  buses: (typeof DRIVERS !== "undefined" ? DRIVERS : []).map((dr, idx) => ({
    id: dr.bus || `MU-0${idx + 1}`,
    driver: dr.name,
    route: dr.route,
    tel: dr.phone,
    on: true
  })),
  notices: [
    { t: "Schedule", h: "Morning Shift Update", b: "Buses depart from Campus Gate on time." },
    { t: "Lost & Found", h: "Found Notice — ID Card", b: "Please collect from the Registrar Office." }
  ],
  draftImg: null,
  draftImgName: "",
  gpsBus: "MU-05",
  gpsAuto: false,
  gpsTimer: null,
  cfg: { date: "2026-11-22", days: [0, 1, 2, 3, 4] }
};