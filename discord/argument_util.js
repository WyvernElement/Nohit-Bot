const NohitService = require("../service/NohitService.js");

function parseForKeywords(guild, args, skipBoss){
    let ID;
    let num;
    for (let i = 0; i < args.length; i++){
        const val = args[i].replace(/<@|>/g, "");
        if (Number.isFinite(Number(val))){
            if (!ID){
                if(NohitService.userData.checkUser(guild, val)){
                    ID = val;
                    args.splice(i--, 1);
                    continue;
                }
            }
            if (!num){
                num = val;
                args.splice(i--, 1);
            }
        }
    }

    let diffList = [];
    for (let j = 0; j < args.length; j++){
        let check = args[j];
        for (let k = j + 1; k <= args.length; k++){
            const d = NohitService.resolveDifficulty(guild, check);
            if (d){
                diffList.push({ d: d.standard, b: d.base, s: j, e: k });
            }
            check += "-" + args[k];
        }
    }
    let compare = { length: 0, item: undefined};
    for (const diff of diffList){
        const len = diff.d.split("-").length;
        if (len > compare.length){
            compare.length = len;
            compare.item = diff;
        }
    }
    let difObj;
    let dif;
    if (compare.item){
        args.splice(compare.item.s, compare.item.e - compare.item.s);
        difObj = compare.item.b;
        dif = compare.item.d;
    }
    
    let boss;
    if (!skipBoss){
        for (let l = 0; l < args.length; l++){
            let name = "";
            for (let m = l; m < args.length; m++){
                name += args[m];
                const b = NohitService.resolveBoss(guild, difObj, name);
                if (b){
                    boss = { b: b, s: l, e: m };
                }
            }
            if (boss){
                break;
            }
        }
        if (boss){
            args.splice(boss.s, ++boss.e);
            boss = boss.b;
        }
        else if (args[0]){
            boss = { name: args.shift(), fail: true };
        }
    }
    return { ID, num, Diff: dif, DiffObj: difObj, Boss: boss};
}

async function getNohitAndReply(message, user, args, diffWarn, bossWarn, idWarn, self, notyours, nfnull, snarky){
    const parsed = parseForKeywords(message.guildId, args, !bossWarn);
    let nohit;
    if (parsed.num){
        nohit = await NohitService.lookup(message.guildId, parsed.num);
        if (!nohit){
            return message.reply(user.getResponse("lfn", "nohit"));
        }
    }
    else{
        if (diffWarn && !parsed.Diff){
            return message.reply(user.getResponse("lfd"));
        }
        if (idWarn && !parsed.ID){
            return { nohit, parsed };
        }
        if (self && parsed.ID && parsed.ID != message.author.id){
            return message.reply(user.getResponse(snarky ?? "lfsnarky"));
        }
        nohit = await NohitService.lookupByBoss(message.guildId, parsed.ID ?? message.author.id, parsed.Diff, parsed.Boss?.name);
        if (!nohit){
            if (bossWarn && (!parsed.Boss || parsed.Boss.fail)){
                return message.reply(user.getResponse("nfb"));
            }
            return message.reply(user.getResponse(nfnull ?? "nfnull", (parsed.ID && parsed.ID != message.author.id) ? "That user hasn't submitted a nohit for this boss!" : "You haven't submitted anything for this boss lol"));
        }
    }
    if (self && nohit.UserID != message.author.id){
        return message.reply(user.getResponse(notyours ?? "lfu", "nohit"));
    }
    return { nohit, parsed };
}

async function getJourneyAndReply(message, user, args, diffWarn, self){ // self indicates that the command cannot be used on other people's journeys
    const parsed = parseForKeywords(message.guildId, args, true);
    let journey;
    if (parsed.num){
        journey = await NohitService.lookupJourney(message.guildId, parsed.num)
        if (!journey){
            return message.reply(user.getResponse("lfn", "journey"));
        }
    }
    else{
        if (diffWarn && !parsed.Diff){
            return message.reply(user.getResponse("lfd"));
        }
        if (self && parsed.ID && parsed.ID != message.author.id){
            return message.reply(user.getResponse("lfsnarky"));
        }
        journey = await NohitService.lookupByUser(message.guildId, parsed.ID ?? message.author.id, parsed.Diff);
        if (!journey){
            return message.reply(user.getResponse("jfnull", (parsed.ID && parsed.ID != message.author.id) ? "That user hasn't" : "You haven't"));
        }
    }
    if (self && journey.UserID != message.author.id){
        return message.reply(user.getResponse("lfu", "journey"));
    }
    if (journey.Difficulty === 'Deleted' && journey.UserID === 0){
        return message.reply(user.getResponse("d", "journey"));
    }
    return { journey, parsed };
}

function rolesGrantedList(roles) {
    if(roles.length === 0){
        return "No roles were granted.";
    }
    if(roles.length === 1){
        return `${roles[0]} was granted!`;
    }
    else{
        let msg = "";
        for(const role of roles){
            msg += role;
            if(role !== roles.at(-1)){
                msg += ", ";
            }
        }
        msg += " were granted!";
        return msg;
    }
}

module.exports = { parseForKeywords, getNohitAndReply, getJourneyAndReply, rolesGrantedList }