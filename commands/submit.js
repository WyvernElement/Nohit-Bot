const { buildNohitEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService");
const DiscordService = require("../service/DiscordService");
const {parseForKeywords} = require("../discord/argument_util");

const Description = "Submits a (or resubmits an existing) nohit for review to the judges."

function isAllowedVideoUrl(rawUrl) {
    let url;
    try {
        const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
        url = new URL(normalized);
    } catch {
        return false;
    }
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be" || host === "youtube.com" || host === "m.youtube.com") {
        return true;
    }
    if (host.endsWith(".youtube.com")) {
        return true;
    }
    if (host === "bilibili.com" || host === "b23.tv" || host.endsWith(".bilibili.com")) {
        return true;
    }
    return false;
}

function normalizeUrl(url){
    if(url.includes("http://") || url.includes("https://")){
        return url;
    }
    else{
        return "https://" + url;
    }
}

async function run(message, args, client, user) {
    if (args.length === 0) {
        return message.reply("Usage: `!submit <difficulty> <boss> <video url> [comment]`.\nExample: `!submit Death ks https://youtu.be/example first try`");
    }

    if(!await ModerationService.getSubmissionsAllowed(message.guildId)){
        return message.reply(user.getResponse("sf", "server"));
    }

    const parsed = parseForKeywords(message.guildId, args);
    
    if (!parsed.Diff){
        return message.reply(user.getResponse("lfd"));
    }
    if (!parsed.DiffObj.isSubmittable){
        return message.reply(user.getResponse("sf", "difficulty"));
    }
    if (!parsed.Boss || parsed.Boss.fail){
        return message.reply(user.getResponse("nfb"));
    }
    
    const url = args.shift();
    if (!url){
        return message.reply(user.getResponse("sfu"));
    }

    if (!isAllowedVideoUrl(url)) {
        return message.reply(user.getResponse("urlf"));
    }

    const normalUrl = normalizeUrl(url);

    const existing = await NohitService.lookupByBoss(
        message.guildId,
        message.author.id,
        parsed.Diff,
        parsed.Boss.textName
    );

    const nohit = await NohitService.submit(
        message.guildId,
        message.author.id,
        parsed.Diff,
        parsed.Boss.textName,
        normalUrl,
        args.join(" ")
    );

    if (nohit === undefined) {
        return message.reply(
            "That submission didn't work. I'd tell you to double check the arguments you gave, but I honestly have no idea what the issue could be either."
        );
    }


    const journey = await NohitService.lookupByUser(message.guildId,  nohit.UserID, nohit.Difficulty);
    const resolved = NohitService.resolveDifficulty(message.guildId, journey.Difficulty);
    const difficulty = resolved ? resolved.base : NohitService.findDifficulty(message.guildId, journey.Difficulty);
    if (!difficulty.special){
        const finalBoss = difficulty.bosses.sort((a,b) => b.progressionOrder - a.progressionOrder)[0];
        let flag = true;
        for (const id of journey.NohitIDs){
            const nohit = await NohitService.lookup(message.guildId, id);
            if (nohit.Boss === finalBoss.textName && nohit.Verification !== "Disqualified"){
                flag = false;
            }
        }
        if (flag && (journey.V + journey.Pending) / difficulty.bosses.length >= 0.8){
            try{ await DiscordService.setRole(message.guildId, message.author.id, "512929151712493588"); } // Add Suffering if the number of bosses remaining is <=20% and includes the final boss
            catch (err){ console.log(err) }
        }
    }
    try{
        if(message.guildId === 512925739012849676) {
            await DiscordService.setRole(message.guildId, message.author.id, "512931344968450066"); // Active
            await DiscordService.removeRole(message.guildId, message.author.id, "512931435435393034"); // On Hiatus
            await DiscordService.removeRole(message.guildId, message.author.id, "512931531069718540"); // Dormant
            await DiscordService.removeRole(message.guildId, message.author.id, "512943514104102932"); // Non-Nohitter
        }
    } // On submission
    catch (err){ console.log(err) }
    
    
    await NohitService.removeReview(message.guildId, nohit.ID);
    const titles = await NohitService.awardTitles(message.guildId, user);
    let awards = "";
    if (titles){
        if (titles.length > 1){
            titles[titles.length - 1] = "and " + titles.at(-1);
        }
        awards = `\nTitle${titles.length > 1 ? "s" : ""} awarded: **${titles.length > 2 ? titles.join("**, **") : titles.join("** **")}**!!`
    }

    const action = existing
        ? `Resubmitted nohit **#${nohit.ID}** (${nohit.Boss} on ${nohit.Difficulty}). Verification was reset to Pending.${awards}`
        : `Submitted nohit **#${nohit.ID}** (${nohit.Boss} on ${nohit.Difficulty}).${awards}`;
    
    const config = await ModerationService.getConfig(message.guildId);
    if(config.submissionLogChannel){
        const specialBoss = NohitService.resolveBoss(message.guildId, difficulty, nohit.Boss).special;
        const remain = specialBoss ? true : (difficulty.bosses.length - journey.getTotal()) + journey.DQ;

        const msg = `**\[${nohit.ID}\]** <@${nohit.UserID}> has ${existing ? 're-submitted their' : 'submitted a new'} nohit for **${nohit.Boss}** on **${nohit.Difficulty}** mode! ${resolveLogString(remain, nohit.Difficulty)}`;

        await DiscordService.sendMessageInChannel(msg, config.submissionLogChannel);

        if (config.journeyLogChannel && (specialBoss || remain === 0)){
            await NohitService.addCompletedJourney(message.guildId, specialBoss ? nohit.ID : journey.ID, difficulty.bias, specialBoss);

            const judges = Array.from(NohitService.userData.judges.get(message.guildId).values());
            const randJudge = judges[Math.floor(Math.random() * judges.length)];
            const msg = ((specialBoss)
            ? `<@${nohit.UserID}> has ${existing ? 're-submitted their' : 'submitted a new'} **${nohit.Difficulty} ${nohit.Boss}** nohit!!`
            : `<@${nohit.UserID}> has completed their nohit journey on **${nohit.Difficulty}** mode!! ${resolved.emojis.join("")}`)
            + ` :tada:\nNow to wait 2.2 billion years for ${randJudge.DefaultAlias} to ${randJudge.Quote}, enjoy the waiting room! ${randJudge.Emoji ?? ":sparkles:"}`;

            await DiscordService.sendMessageInChannel(msg, config.journeyLogChannel);
        }
    }

    return message.reply(action);
}

function resolveLogString(remaining, difficultyText){
    switch(remaining){
        case 0: return `This was their final nohit on **${difficultyText}**!!`;
        case 1: return `They have **1** nohit remaining!!`;
        case true: return "";
        default: return `They have **${remaining}** nohits remaining!!`
    }
}

module.exports = {
    run,
    Description
};
