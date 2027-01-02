/* Reference data. Visitors' own plans and results stay in their browser (store.js), never here. */
const TYPES = {
  explain: "New tool or news",
  howto: "How-to or side hustle",
  series: "Day-by-day challenge",
  warn: "Warning or AI gone wrong",
  myth: "Myth buster",
  test: "Test or side-by-side",
  story: "My story",
  skit: "Skit or AI characters",
  photo: "Photo or quote post"
};
const KINDS = {
  threat: "Hidden threat",
  surprise: "Surprising truth",
  cost: "Cost of missing it",
  payoff: "What you get",
  clock: "Goal with a clock",
  question: "Question",
  confess: "Confession",
  proof: "Proof or test",
  quote: "Quote"
};
/* slot: which hook position it suits. v views, f followers, s seconds, d date, how: what was actually read. */
const BANK = [
  // Outside numbers
  {id:"o-clock7",k:"clock",slot:[1,3],t:"Day 1 of trying to [goal with a number] in [days]",ex:"Day 1 of me attempting to make $1.4k in 7 days",v:2360000,f:29600,s:129,d:"Nov 7",by:"Seen on TikTok",ty:["series","howto","story"]},
  {id:"o-day2",k:"clock",slot:[3],t:"Stay tuned for day [number], I guess",ex:"stay tuned for day 2 i guess",v:2050000,f:3000,s:45,d:"Nov 9",by:"Seen on TikTok",ty:["series","story"]},
  {id:"o-can30",k:"clock",slot:[1],t:"Can we [big goal] in [days]?",ex:"Can we make $8,000 in side hustles in 30 days?!",v:1160000,f:13700,s:146,d:"Nov 20",by:"Seen on TikTok",ty:["series","howto","test"]},
  {id:"o-town",k:"clock",slot:[1],t:"Can [unlikely team] make us [amount]? Day [number]",ex:"Can a town of AI agents make us $1,000? Day 2",v:182000,f:3100,s:62,d:"Oct 19",by:"Seen on TikTok",ty:["series","test","skit"]},
  {id:"o-day48",para:1,k:"clock",slot:[1],t:"Day [number] of building [thing people can picture]",ex:"Day 48 of a vibe-coded ragdoll game",v:10300000,f:101000,s:30,d:"Dec 24",by:"Seen on TikTok",ty:["series","test"]},
  {id:"o-destroy",k:"threat",slot:[1],t:"[New thing] is destroying [thing people love]",ex:"Roblox games are getting taken over by AI and the entire Roblox world wants them gone",v:779524,s:37,d:"Nov 13",by:"Seen on YouTube Shorts",how:"t",ty:["warn","explain","myth"]},
  {id:"o-nevertrust",k:"threat",slot:[1],t:"Never trust [popular tool] with [thing that matters]",ex:"Never Trust ChatGPT With Money",v:890000,f:148000,s:40,d:"Dec 25",by:"Seen on TikTok",ty:["warn","myth","test"]},
  {id:"o-ifcall",k:"threat",slot:[1],t:"If you ever get [scary moment], don't [normal reaction]",ex:"If you ever get a panicked call from your child screaming for help, don't say their name.",v:465000,f:10400,s:73,d:"Dec 29",by:"Seen on TikTok",ty:["warn","howto"]},
  {id:"o-control",para:1,k:"threat",slot:[1],t:"[Expert]: get [thing] under control before [bad outcome]",ex:"AI pioneer Hinton: \"Get AI under control\"",v:4390000,d:"Dec 27",by:"Seen on a TV station on TikTok",ty:["warn","explain"]},
  {id:"o-lies27",k:"threat",slot:[1],t:"[Tool] just admitted it [bad thing] [number]% of the time",ex:"ChatGPT just revealed it lies 27% of the time",v:172000,f:10400,d:"Oct 20",by:"Seen on TikTok",ty:["warn","myth"],note:"The 27% is that creator's claim, not checked. Borrow the shape, never the number."},
  {id:"o-11ways",k:"threat",slot:[1,2],t:"[Number] ways someone breaks your [thing]. Which one did you forget to check?",ex:"11 ways someone breaks your vibe-coded app. Which one did you forget to check?",v:37000,f:2900,s:27,d:"Nov 30",by:"Seen on TikTok",ty:["warn","howto","explain"]},
  {id:"o-sued",k:"cost",slot:[1,2],t:"How [thing you're proud of] gets [painful cost] before [first win]",ex:"How a vibe-coded app gets sued for six figures before its first sale",v:30500,f:2900,d:"Dec 3",by:"Seen on TikTok",ty:["warn","explain"]},
  {id:"o-17agents",k:"surprise",slot:[1],t:"[Company] gave [AI] a serious job. It did [absurd thing] instead",ex:"OpenAI gave 17 agents chip software. They had a group wedding instead",v:1330000,f:134000,s:173,d:"Dec 25",by:"Seen on TikTok",ty:["warn","story","skit","explain"]},
  {id:"o-mortgage",k:"confess",slot:[1],t:"[AI tool] convinced me to [terrible decision]",ex:"ChatGPT convinced me to mortgage my house",v:555000,f:19800,s:85,d:"Nov 7",by:"Seen on TikTok",ty:["story","skit","warn"],note:"Looks like satire. Only use it for something that happened, or label it a skit."},
  {id:"o-exchange",k:"proof",slot:[1],t:"This is a real exchange I had with [AI tool]",ex:"real exchange I had with ChatGPT",v:2570000,f:71000,s:95,d:"Dec 21",by:"Seen on TikTok",ty:["story","warn","myth"]},
  {id:"o-boughtscam",k:"proof",slot:[1],t:"I bought every [suspicious product] so you don't have to",ex:"I bought every AI scam product",v:3260000,f:226000,s:74,d:"Nov 12",by:"Seen on TikTok",ty:["test","myth","warn"]},
  {id:"o-best",k:"question",slot:[1],t:"Is this the best [tool] for [people like you]?",ex:"Is this the best coding language for AI agents?",v:607481,f:30400,s:118,d:"Dec 29",by:"Seen on TikTok",how:"f",ty:["explain","test"]},
  {id:"o-whatworld",k:"surprise",slot:[1],t:"Apparently [big name] just [did something odd]. What in the world?",ex:"Apparently, Anthropic just dropped a new programming language. What in the world?",v:278822,f:155000,s:70,d:"Dec 19",by:"Seen on TikTok",how:"t",ty:["explain"]},
  {id:"o-suck",k:"question",slot:[1],t:"How come everyone else gets [great result] but yours [falls flat]?",ex:"How come people are making crazy looking games but your vibe coded game sucks",v:640000,f:46900,s:148,d:"Oct 21",by:"Seen on TikTok",ty:["howto","explain","myth"]},
  {id:"o-automated",k:"proof",slot:[1,3],t:"I automated my whole [part of life] with [tool]",ex:"I automated my whole life with Claude",v:733000,f:8500,s:60,d:"Dec 22",by:"Seen on TikTok",ty:["howto","story","test"]},
  {id:"o-noface",k:"payoff",slot:[1,3],t:"You don't have to [thing they dread]",ex:"You don't have to show your face",v:2850000,f:17800,s:48,d:"Nov 9",by:"Seen on TikTok",ty:["howto"]},
  {id:"o-toolate",k:"cost",slot:[2],t:"Start before it's too late",ex:"Start before it's too late",v:1180000,f:8400,d:"Nov 6",by:"Seen on TikTok",ty:["howto","series"]},
  {id:"o-1000",k:"question",slot:[1],t:"What would you do with [amount]?",ex:"What would you do with $1,000?",v:3570000,d:"Dec 21",by:"Seen on TikTok",ty:["howto","series","photo"]},
  {id:"o-gatekept",k:"cost",slot:[1,2],t:"Is this the most gatekept [thing] of 2027?",ex:"Is this the most gatekept side hustle of 2027?",v:165000,d:"Dec 10",by:"Seen on YouTube Shorts",ty:["howto","explain"]},
  {id:"o-broken",k:"payoff",slot:[1,3],t:"[Tool you know] + [new tool] is broken",ex:"Amazon + Claude is broken",v:1340000,d:"Oct 15",by:"Seen on TikTok",ty:["howto","explain"]},
  {id:"o-race",para:1,k:"proof",slot:[1,3],t:"Same [job], two [tools]. Watch the clock",ex:"Two coding tools on the same 15 MB file",v:66909,f:188000,s:43,d:"Dec 30",by:"Seen on TikTok",ty:["test","explain"],note:"Under his follower count, so a modest result."},
  {id:"o-dontshow",k:"threat",slot:[1,2],t:"Don't show this to [person who would want it]",ex:"DONT show this to a boy mom",v:62500000,d:"date not given",by:"virlo's hook list, updated Nov 20",how:"l",ty:["skit","howto"]},
  {id:"o-three",k:"payoff",slot:[1,3],t:"I made [thing they want] using these three [free tools]",ex:"I designed my home using these three apps",v:112200000,d:"date not given",by:"virlo's hook list, updated Nov 20",how:"l",ty:["howto"]},
  // Two big business accounts, December 2026. x = times that account's usual post.
  {id:"c-3ways",k:"payoff",slot:[1,3],t:"The only 3 ways to [get what they want]",ex:"The Only 3 Ways To Get More Customers",v:109858,x:6.2,s:28,d:"Dec 27",by:"A big business account, TikTok",ty:["howto","myth"]},
  {id:"c-better",k:"payoff",slot:[1,3],t:"How to find better [customers, clients or ideas]",ex:"How To Find Better Customers",v:61902,x:3.5,s:54,d:"Dec 21",by:"A big business account, TikTok",ty:["howto"]},
  {id:"c-decade",k:"quote",slot:[1],t:"A mediocre [thing] done for a decade beats a perfect [thing] done for a day",ex:"A mediocre plan done for a decade beats a perfect plan done for a day.",v:74900,x:4.3,s:54,d:"Dec 5",by:"A big business account, TikTok",ty:["photo","story","howto"]},
  {id:"c-wants",k:"surprise",slot:[1,2],t:"Everyone wants [the prize]. No one wants [the price]",ex:"Everyone wants to be successful. No one wants to be embarrassed.",v:43800,x:2.5,s:29,d:"Dec 9",by:"A big business account, TikTok",ty:["photo","myth","story"]},
  {id:"c-poison",k:"threat",slot:[1],t:"[Everyday habit] is poison",ex:"Judgement is poison",v:180161,x:8.8,s:56,d:"Dec 16",by:"A big business account, TikTok",ty:["myth","warn","story"],note:"TikTok marks this post as an ad, so some views may be paid."},
  {id:"c-eyes",k:"question",slot:[1,2],t:"Close your eyes for a second. Think about how you [painful habit]",ex:"Close your eyes for a second. Think about how you talk to yourself on a bad day",v:170635,x:8.4,s:28,d:"Dec 3",by:"A big business account, TikTok",ty:["story","warn","photo"],note:"TikTok marks this post as an ad, so some views may be paid."},
  {id:"c-100",k:"payoff",slot:[1,3],t:"A real way to go from [small amount] to [big amount]",ex:"A real way to go from $100 to $10,000 and it works!",v:122508,x:6,s:67,d:"Dec 4",by:"A big business account, TikTok",ty:["howto","series"],note:"Only use it with proof on screen. TikTok marks this post as an ad, so some views may be paid."},
  {id:"c-house",k:"payoff",slot:[1,3],t:"There's probably [amount] worth of [stuff] in your [place]",ex:"There's probably $1-$10k worth of stuff to sell in your house",v:31842,x:1.6,s:25,d:"Dec 3",by:"A big business account, TikTok",ty:["howto"],note:"TikTok marks this post as an ad, so some views may be paid."},
  // Untested fill-in lines
  {id:"i-pass",k:"threat",slot:[1],t:"Your [thing you trust] can pass every test and still be wrong",by:"Untested idea",ty:["warn","explain","myth"]},
  {id:"i-look",k:"cost",slot:[2],t:"And you won't know, because it [looks fine] until [someone else finds it]",by:"Untested idea",ty:["warn","explain","myth"]},
  {id:"i-stay",k:"payoff",slot:[3],t:"Stay, and I'll give you the one [question or step] that caught it",by:"Untested idea",ty:["warn","myth","story","explain"]},
  {id:"i-pitched",k:"cost",slot:[2],t:"And I'd already [acted on it]",by:"Untested idea",ty:["warn","story"]},
  {id:"i-butonly",k:"payoff",slot:[1,3],t:"[Tool] can help you [goal], but only if you [one condition]",by:"Untested idea",ty:["howto","explain","myth"]},
  {id:"i-knows",k:"threat",slot:[1],t:"You think AI knows when it's wrong. It doesn't.",by:"Untested idea",ty:["warn","myth"]},
  {id:"i-wrong",k:"threat",slot:[1],t:"You're doing [thing] wrong",by:"Untested idea",ty:["howto","myth"]},
  {id:"i-wontfix",k:"surprise",slot:[1],t:"This one [tool] won't fix your [problem]",by:"Untested idea",ty:["myth","explain"]},
  {id:"i-before",k:"cost",slot:[1,2],t:"Watch this before you [thing they're about to do]",by:"Untested idea",ty:["warn","howto","myth"]},
  {id:"i-almost",k:"confess",slot:[1],t:"I almost didn't post this",by:"Untested idea",ty:["story"]},
  {id:"i-callout",k:"question",slot:[1],t:"If you're a [very specific person], this is for you",by:"Untested idea",ty:["howto","story","warn"]},
  {id:"i-without",k:"payoff",slot:[1,3],t:"How to get [what they want] without [what they dread]",by:"Untested idea",ty:["howto","explain"]},
  {id:"i-dumbest",k:"confess",slot:[1],t:"The dumbest thing I did when I [moment]",by:"Untested idea",ty:["story"]},
  {id:"i-years",k:"payoff",slot:[1,3],t:"It took me [years] to learn this. You'll have it in under a minute",by:"Untested idea",ty:["story","howto"]},
  {id:"i-nobody",k:"surprise",slot:[1],t:"Nobody talks about [problem]",by:"Untested idea",ty:["warn","myth"],note:"Launch videos on X that opened this way got 0.28 views per follower, close to a plain demo."},
  {id:"i-never",k:"threat",slot:[1],t:"Never do this if you want [result]",by:"Untested idea",ty:["howto","warn"]},
  {id:"i-textmsg",k:"surprise",slot:[1],t:"Your first product idea is sitting in your text messages",by:"Untested idea",ty:["howto"]},
  {id:"i-stoplook",k:"surprise",slot:[1],t:"Stop looking for a business idea. You already have one",by:"Untested idea",ty:["howto","story"]},
  {id:"i-askhelp",k:"payoff",slot:[1,3],t:"If people ask you for help, you can sell it",by:"Untested idea",ty:["howto"]},
  {id:"i-skip",k:"cost",slot:[2],t:"Here's the [AI] step everyone skips",by:"Untested idea",ty:["howto","explain"]},
  {id:"i-find",k:"threat",slot:[1],t:"Your product isn't bad. Nobody can find it",by:"Untested idea",ty:["howto"]},
  {id:"i-quit",k:"cost",slot:[2],t:"Most people quit right before this step",by:"Untested idea",ty:["howto","series","story"]},
  {id:"i-weekend",k:"cost",slot:[1,2],t:"Most people will waste this [holiday or weekend]",by:"Untested idea",ty:["howto","series"]},
  {id:"i-knowif",k:"threat",slot:[1],t:"[Number] ways to know if [someone you love] is headed for [feared outcome]",by:"Untested idea",ty:["warn","howto","myth"]},
  {id:"i-turnedout",k:"surprise",slot:[1],t:"I paid [small amount] for [ordinary thing]. It turned out to be [shocking result]",by:"Untested idea",ty:["story","test"],note:"Only for something that happened."},
  {id:"i-noticed",k:"surprise",slot:[1,2],t:"I didn't even care about [the obvious prize]. I noticed [odd detail]",by:"Untested idea",ty:["story","warn"]},
  {id:"i-stillstuck",k:"payoff",slot:[1,3],t:"If you still [struggle] with [tool], all you have to do is [oddly simple fix]",by:"Untested idea",ty:["howto","explain"]},
  {id:"i-greeting",k:"surprise",slot:[1],t:"[Same odd greeting every time], said somewhere it doesn't belong",by:"Untested idea",ty:["series","skit","story"]},
  {id:"i-mightfail",k:"clock",slot:[3],t:"Follow to see if I make it or fail in public",by:"Untested idea",ty:["series","story"]}
];
/* The seven big questions, then the details that get forgotten. */
const QS = [
  {id:"who",q:"Who is it for?",f:["who","pain"]},
  {id:"now",q:"What's it about, and why now?",f:["about","timing"]},
  {id:"goal",q:"What's the goal?",f:["goal","comment","pass"]},
  {id:"stop",q:"What stops the scroll?",f:["h1","h1src","h2","h3","frame"]},
  {id:"fight",q:"What's the fight?",f:["obstacle","turn","reveal","proof"]},
  {id:"set",q:"Where does it happen?",f:["place","prop","wear","cast"]},
  {id:"next",q:"What do they do next?",f:["tip","cta","last"]},
  {id:"forget",q:"What usually gets forgotten?",f:["truth","share","feel","format","words","reuse","label"]}
];
const F = {
  who:{l:"One person, not a crowd",o:[["[One person you know, and what their day is like]","i"],["Someone short on time and cash who wants a side hustle","i"],["People who build apps with AI","y"],["Content creators growing from zero","y"],["Side hustlers looking for a first sale","y"],["Moms fitting work around the kids","y"],["Dads who want their evenings back","y"],["Working people worried AI will take their job","y"],["Skeptics with a good idea they never started","y"],["Small business owners who do everything themselves","i"]]},
  pain:{l:"What's bugging them today",o:[["They can't tell when AI is wrong","y"],["No time after work","y"],["Money is tight this month","y"],["Too many options, so they never start","y"],["They tried once and nobody watched","i"],["They feel late to AI","i"],["They're waiting to feel qualified","i"],["They want proof it works before they start","i"],["They're afraid of being judged","i"]]},
  about:{l:"One sentence a stranger would get",o:[["[Thing] lets you [result] without [pain]","y"],["We tested whether [claim] is true","i"],["[Event] happened, and here's what it means for you","i"],["I tried to [goal] and hit [problem]","y"]]},
  timing:{l:"Is there a clock on it?",o:[["Works any time","y"],["New Year: goals and fresh starts","y"],["Breaking news: post within 48 hours","y"],["Tax season","i"],["Valentine's Day","i"],["Mother's Day or Father's Day","i"],["Back to school","i"],["Black Friday and holiday deals","y"],["End of year","y"],["A free offer or deadline that ends on [date]","i"]]},
  goal:{l:"Pick one",o:[["Trust: they believe the next thing we say","y"],["Followers: they want part two","y"],["Comments: they tell us their story","y"],["Shares: they send it to someone","i"],["Visits to my site or shop","y"]]},
  comment:{l:"The comment we want to earn",o:[["\"This is so me\"","i"],["\"That happened to me too\"","i"],["\"I don't agree, and here's why\"","i"],["\"Sending this to [person]\"","i"],["\"Wait, does it work on mine?\"","i"],["\"Did you make it?\"","y"]]},
  pass:{l:"How we'll know it worked",o:[["Beats my typical video three times over, and at least 5 comments","i"],["Beats my best post so far","i"],["1 new follower for every 100 views","i"],["People watch past second 7 (check TikTok's own chart)","w"],["10 people share it","i"]]},
  h1:{l:"Hook 1: a threat they don't know about",slot:1},
  h1src:{l:"Where's the proof that hook 1 is true?",o:[["We tested it ourselves: [what and when]","y"],["[Publication], [date]: [the finding in one line]","w"],["It happened to me, and I have the screenshot","y"],["No proof yet, so don't film it","w"]]},
  h2:{l:"Hook 2: what it costs them (by second 7)",slot:2},
  h3:{l:"Hook 3: what they get by staying",slot:3},
  frame:{l:"First frame with the sound off",o:[["Hook 1 in big text over the problem happening","w"],["A red FAILED or WRONG stamp lands on something that looked fine","i"],["My face, close, holding the object","y"],["The end result first, then rewind","w"],["A character doing something impossible","y"],["Me somewhere this doesn't belong","i"],["An object nobody can explain yet","i"]]},
  obstacle:{l:"What stands in the way",o:[["The normal fix only catches what you think of","i"],["It costs money they don't have","y"],["It takes time they don't have","y"],["The expert advice was wrong","y"],["I did it right and it still failed","y"],["The tool confidently lied","y"],["The clock is running out","w"]]},
  turn:{l:"The surprise that flips it",o:[["But the fix is free and already out","i"],["But the thing that broke it is the thing that fixes it","y"],["But it only works if you [one condition]","y"],["But here's the catch","w"],["But the simple version won","i"],["But wait, there's more","y"],["But I was the problem","y"]]},
  reveal:{l:"What we show at the peak",o:[["A side-by-side race with a clock on screen","w"],["The real result, uncut, on screen","w"],["The thing breaking, live","w"],["Before and after in one move","y"],["The number on day [N]","w"],["The myth, stamped true or false","y"]]},
  proof:{l:"Proof on screen",o:[["A screen recording of the real thing","w"],["The source page with the line highlighted","y"],["The receipt or dashboard, numbers visible","y"],["Me doing it by hand","y"],["Nobody has checked this yet: say so","y"]]},
  place:{l:"Place: somewhere that raises a question",o:[["Where the thing happens, not at a desk","i"],["In the parked car before a shift","i"],["Kitchen table, late at night","i"],["Out on the street or at the beach","y"],["On the screen itself, full frame","w"]]},
  prop:{l:"Prop: one object that matters to the story",o:[["A stack of printed pages","i"],["A red FAILED stamp","i"],["A timer running down","i"],["The phone or laptop it happened on","i"],["No prop, because the screen is the prop","i"]]},
  wear:{l:"Clothes: what you'd wear for the real thing",o:[["Work clothes, straight from the day job","i"],["The same outfit every episode","i"],["Something that clashes with the place","i"],["Nobody on camera","i"]]},
  cast:{l:"Who's in it, and what could they lose?",o:[["Me, with something real at risk","i"],["A skeptical friend who doubts it","i"],["An AI character, labelled as AI","y"],["A stranger trying it for the first time","i"],["Voice only","y"]]},
  cta:{l:"One ask that matches the goal",o:[["What's the last thing an AI got wrong for you?","i"],["Tell me your idea in five words","y"],["Are you team [A] or team [B]?","w"],["Vote A, B or C. The top answer is tomorrow's video","y"],["Follow to see if I make it or fail","y"],["Send this to the friend who needs it","i"],["Find the link at [my site]","y"],["Save this for when you [moment]","w"],["DM me [word] for [guide that's finished]","i"]]},
  last:{l:"The last second",o:[["The last line runs straight into hook 1","y"],["End on the same shot we opened with","y"],["Cut before the answer to the next question","y"],["Hold on the result, no goodbye","i"]]},
  truth:{l:"What could be untrue or oversold?",o:[["Nothing said that isn't in the source","y"],["Say it's early and could change","w"],["Say our test was small","y"],["Don't promise income","y"],["Don't say \"always\", \"never\" or \"first ever\"","i"]]},
  tip:{l:"So what? The one thing they can do with it today",o:[["Give the AI something it has never seen, then check it","i"],["Ask it: what would prove this wrong?","y"],["Write down the last three things people asked you for help with","y"],["Set a 20-minute timer and start","i"]]},
  share:{l:"Who would they send it to, and why",o:[["A friend who trusts AI too much","i"],["A friend who has had an idea for years","y"],["A coworker, because it makes them look smart","i"],["A parent, to keep them safe","w"],["Their group chat, to pick a side","w"]]},
  feel:{l:"The one feeling they leave with",o:[["Relieved: I know what to check now","i"],["Hopeful: I could do that","y"],["Fired up: the time is now","y"],["Let in on something","i"],["Seen: that's me","y"]]},
  format:{l:"How we film it, and how long",o:[["Voice over screen recording, 60 to 90 seconds","w"],["Talking head with cutaways, 60 seconds","y"],["AI shots with my voice, 45 to 60 seconds","y"],["One take, no cuts, 30 seconds","w"],["Photo post, 5 to 7 slides","y"],["Skit with two characters, 30 to 45 seconds","y"]]},
  words:{l:"Words to say, show and tag",o:[["AI, vibe coding, build in public","y"],["Side hustle, make money online","y"],["AI, side hustle, new year","y"]]},
  reuse:{l:"Clips we already have",o:[["Check my camera roll first","y"],["Clips of me talking to camera","y"],["Screen recordings I already made","y"],["Nothing fits, so film it new","i"]]},
  label:{l:"Labels and permission",o:[["Turn on TikTok's AI label if any voice or shot is AI","y"],["No real person made with AI","y"],["Music from TikTok's commercial library","i"],["Nothing to label","i"]]}
};
/* Starter set for each type: hook ids, then the fight and the ending. Shapes seen in the research, not proven recipes. */
const START = {
  explain:{h1:"i-pass",h2:"i-look",h3:"i-stay",obstacle:0,turn:3,reveal:0,proof:0,cta:0,format:0,frame:0},
  howto:{h1:"o-noface",h2:"i-quit",h3:"i-years",obstacle:2,turn:0,reveal:1,proof:3,cta:7,format:1,frame:3},
  series:{h1:"o-clock7",h2:"o-toolate",h3:"i-mightfail",obstacle:6,turn:4,reveal:4,proof:2,cta:4,format:1,frame:2},
  warn:{h1:"o-nevertrust",h2:"i-pitched",h3:"i-stay",obstacle:5,turn:2,reveal:2,proof:1,cta:0,format:0,frame:1},
  myth:{h1:"i-knows",h2:"i-before",h3:"i-stay",obstacle:3,turn:1,reveal:5,proof:1,cta:2,format:1,frame:1},
  test:{h1:"o-best",h2:"i-look",h3:"o-race",obstacle:4,turn:4,reveal:0,proof:0,cta:2,format:0,frame:3},
  story:{h1:"i-dumbest",h2:"i-pitched",h3:"i-stay",obstacle:4,turn:6,reveal:3,proof:2,cta:1,format:1,frame:2},
  skit:{h1:"o-17agents",h2:"i-look",h3:"o-day2",obstacle:5,turn:5,reveal:2,proof:4,cta:3,format:5,frame:4},
  photo:{h1:"i-knows",h2:"i-before",h3:"i-butonly",obstacle:1,turn:1,reveal:3,proof:1,cta:5,format:4,frame:0}
};
const RULES = [
  {h:"Say something surprising, not another quote",b:[["Surprising truth, account B",1.26,"6 posts"],["Surprising truth, account A",1.25,"8 posts"],["Quote, account A",0.81,"12 posts"],["Question, account A",0.64,"3 posts"],["Question, account B",0.63,"9 posts"],["Quote, account B",0.57,"10 posts"]],unit:"times their usual post",p:"Two very different accounts, same order. Plain quotes and questions fell short of their own average.",s:"96 TikToks, December 3 to 29, 2026. Sorted from captions, videos not watched. Small groups, so a hint.",u:"Results: which openings beat the usual"},
  {h:"Put a goal and a clock on it",b:[["$1.4K in 7 days, day 1",2360000,"29.6K followers"],["\"Stay tuned for day 2\"",2050000,"3K followers"],["$8,000 in 30 days",1160000,"13.7K followers"]],p:"Small accounts got the biggest jumps when nobody knew how it would end.",s:"TikTok search, Nov 7 to 20, 2026. Captions and counts read, videos not watched.",u:"Hook bank: Goal with a clock"},
  {h:"Open on something people stand to lose",b:[["Loss or \"this is over\" opening",1.80,"55 videos"],["Pain point",0.52,"163 videos"],["Plain product demo",0.25,"520 videos"]],unit:"views per follower",p:"The gap shrinks to 0.35 against 0.16 when accounts of similar size are compared, so treat it as a lean, not a law.",s:"forkoff, 1,075 launch videos on X, Oct 2026. They sell launch services. X launches are not TikToks.",u:"Question 4: Hook 1"},
  {h:"Test it or race it instead of explaining it",b:[["\"Is this the best language for AI agents?\"",607481,"TikTok"],["New language, with the catch said out loud",278822,"TikTok"],["Same file, two tools",66909,"TikTok"],["\"The new language, explained\"",2176,"YouTube"]],p:"All four are about brand new coding languages from the past two weeks. The plain explainer was on a small channel, so part of the gap is reach.",s:"TikTok and YouTube search, Dec 19 to 30, 2026.",u:"Question 5: The reveal"},
  {h:"A minute or more is fine if it keeps moving",b:[["1 to 3 minutes",1.85,"reach 1M views"],["Under 10 seconds",0.43,"reach 1M views"]],unit:"% of TikToks",p:"Inside the same account the gain is small, 1.06 times. Length doesn't make a video good. It gives the story room.",s:"viral.app, 3.3 million videos, Oct 2025 to Aug 2026. They sell a tool.",u:"Forgotten details: format"},
  {h:"Judge an opening by who leaves in 3 seconds",b:[["Under 55% left",71,"10 of 14 trials"],["55 to 65% left",75,"21 of 28 trials"],["65 to 75% left",55,"17 of 31 trials"],["75% or more left",4,"1 of 26 trials"]],unit:"%",p:"The bars show how many trial reels passed 1,000 views. Once three in four people left early, almost nothing got through.",s:"Pozy, 99 trial reels on two accounts, Nov 19 to Dec 23, 2026. They sell a posting tool. A hint, not proof.",u:"Test: the line to beat"},
  {h:"Land the second hook by second 7",b:[["Watched past second 7",0.37,"link to reach"],["Watched past second 3",0.28,"link to reach"]],unit:"correlation",p:"Staying to second 7 tracked reach better than staying to second 3. The data is from a Chinese app in 2022, so check it on your own chart.",s:"ReelsBot review of Kuaishou data, Oct 30, 2026.",u:"Question 4: Hook 2"},
  {h:"Talk right away, with words on the first frame",b:[["Speak within 2 seconds",84,"of spoken videos"],["Text on the first frame, TikTok",63,"of videos"]],unit:"%",p:"The same creators cut about every 2.3 seconds, 3.1 on TikTok. This is what big creators do, not proof of why they win.",s:"Shortform Kit, 167 videos by 21 large creators, measured Nov 17, 2026.",u:"Question 4: First frame"},
  {h:"Say the catch out loud",b:[["\"But here's the catch. There's always a catch.\"",278822,"TikTok"],["The same video",128000,"YouTube"]],p:"The video praises a new language, then says it's too early to judge. That's the trust move: they hear the bad news from you first.",s:"One TikTok, Dec 19, 2026. Transcript read.",u:"Question 5: The turn"},
  {h:"Ask people to pick a side",b:[["Views",779524,""],["Comments",1700,""]],p:"It ends with \"are you team human or team robot?\" Naming two sides is an easier comment to write than \"thoughts?\"",s:"One YouTube Short, Nov 13, 2026. Transcript read.",u:"Question 7: The ask"},
  {h:"Post more often",b:[["Total views, posting twice as often",2.41,"times"],["Views per post",0.94,"times"]],unit:"times",p:"Each post loses a little and the total more than doubles. More than six hashtags brought no gain.",s:"viral.app, 3.3 million videos, Oct 2025 to Aug 2026.",u:"Results: log every post"}
];
const GATE = ["A stranger can say the question in one sentence","Someone wants something specific and is blocked on screen","Every beat joins with \"but\" or \"so\", never \"and then\"","The turn was set up earlier","The turn has irony in it","Something costs somebody","The last line lifts without preaching","The ending gives them a real choice","No talk about format, tests or the algorithm","Read aloud, it sounds like you","You'd keep watching at 3, 6, 9 and 12 seconds","The big question stays open until the reveal","Nothing staged is passed off as real"];
/* One check, both ends of the video. First three are about hook 1, the last about the takeaway. */
const CARE = ["Nobody could answer \"duh\"","They feel something right away","It leaves a question open","They know what to do with it"];
/* Openings people have heard many times. A nudge, based on judgment, not data. */
const WORN = [/^nobody talks about/i,/^you'?re doing .+ wrong/i,/^never do this/i,/before it'?s too late/i,/^did you know/i,/^most people (will|don'?t)/i,/things? (you|everyone) (need|should) to know/i,/game.?changer/i];
/* What each beat could leave people asking, shown as a faint example. */
const ASKS = {h1:"How can that be true?",h2:"Could that happen to me?",h3:"What's the twist?",about:"So what's the problem with it?",obstacle:"Is there any way around it?",turn:"Does that really work?",reveal:"Does it work for me?",cta:"The question your next video answers"};
