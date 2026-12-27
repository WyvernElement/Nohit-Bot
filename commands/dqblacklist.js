const NohitService = require("../service/NohitService.js");

const { parseForKeywords } = require("../discord/argument_util.js");

const Description = "Allows you to remove and blacklist your nohits from being added to the DQ archive, as well as offering the ability to opt out entirely.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!dqblacklist <id>` or `!dqb <boss> <difficulty>` to remove and blacklist specific DQs, or `!dqb optout` to remove and blacklist ALL of your DQs.\nExample: `!dqb 12504` or `!dqblacklist d ks`");
    }

    if (args[0].toLowerCase() === 'optout' || args[0].toLowerCase() === 'optin'){
        return message.reply(
            user.getResponse((await NohitService.archiveOptOut(message.guildId, user))
            ? "dqoo"
            : "dqoi"));
    }

    let flag;
    let judge = NohitService.checkJudge(message.guildId, user.ID);
    const parsed = parseForKeywords(message.guildId, args);
    if (judge){
        if (parsed.ID && parsed.ID != user.ID){
            user = NohitService.userData.getUser(message.guildId, parsed.ID);
        }
    }
    if (parsed.num){
        nohit = await NohitService.lookup(message.guildId, parsed.num);
        if (!nohit){
            return message.reply(user.getResponse("lfn", "DQ"));
        }
        if (!judge && nohit.UserID != message.author.id){
            return message.reply(user.getResponse("lfu", "nohit"));
        }
        flag = await NohitService.addBlacklist(message.guildId, user, parsed.num, true);
    }
    else{
        if (!parsed.Diff){
            return message.reply(user.getResponse("lfd"));
        }
        if (!parsed.Boss){
            return message.reply(user.getResponse("nfb"));
        }
        nohit = await NohitService.lookupByBoss(message.guildId, user.ID, parsed.Diff, parsed.Boss.name);
        flag = await NohitService.addBlacklist(message.guildId, user, parsed.Diff, parsed.Boss.textName);
        if (!nohit){
            return message.reply(user.getResponse(flag ? "dqma" : "dqmr"));
        }
    }
    if (nohit.Verification != "Disqualified"){
        return message.reply(user.getResponse(flag ? "dqva" : "dqvr"));
    }

    return message.reply(user.getResponse(flag ? "dqa" : "dqr"));
}

module.exports = {
    run,
    Description
}