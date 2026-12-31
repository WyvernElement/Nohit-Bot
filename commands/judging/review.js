const DiscordService = require("../../service/DiscordService");
const NohitService = require("../../service/NohitService.js");
const {v, dq} = require("../../discord/emoji_util");
const ModerationService = require("../../service/ModerationService");
const {rolesGrantedList} = require("../../discord/argument_util");

const Description = `Judges a given nohit by ID. "next" and "undo" are also accepted as arguments.`;

async function run(message, args, client, user) {

    const parsed = await parseNohit(message.guildId, args, message.author.id);

    if (parsed.missing){
        return message.reply("Usage: `!review <identifier: either ID or next/left empty or undo> <verification> <optional comment>`.\nExample: `!review next dq sorry, you were 5 seconds under mnl.` or `!review 37082 v` or `!r undo`");
    }
    if (parsed.next){
        return message.reply("No next nohit to judge!");
    }
    if (parsed.prev){
        return message.reply("No previous review to undo!");
    }
    if (parsed.id){
        return message.reply("Nohit ID not recognized!");
    }
    if (parsed.special){
        return message.reply("That's not an ID, but I don't know what it's supposed to be. Help me out here.");
    }
    if (parsed.notJudge){
        return message.reply("You can only use next and undo if you are a judge. Review by ID instead. Or just make yourself a judge. You're an admin.");
    }
    if (parsed.completed){
        return message.reply("This journey's already been completely judged, go find a different one.");
    }
    if (parsed.UserID === message.author.id){
        return message.reply("You can't judge your own nohits lol");
    }

    let member = await ModerationService.getUser(message.guildId, parsed.UserID);
    let discordMember = null;
    try {
        discordMember = await DiscordService.getMember(parsed.UserID);
    }
    catch (e){
        console.error(e);
    }

    if (parsed.undone){
        try {
            const channel = await DiscordService.getDM(parsed.UserID);
            for (const id of parsed.reviewMessage) {
                const msg = await channel.messages.fetch(id);
                await msg.edit(`**This review was reverted.**
              ${(parsed.apology.length > 0) ? `\nA message from the perpetrator: "${parsed.apology}"` : ""}`);
            }
        }
        catch (e){
            console.log(`**[${parsed.nohitId}]** DM review message could not be fetched.`)
        }
        if (parsed.verified){
            await NohitService.removeDQ(message.guildId, parsed.nohitId);
        }
        return message.reply(`Review on **${parsed.nohitId} - ${parsed.boss}** successfully undone!`);
    }


    let joke = args[0]?.includes("j");
    const flag = parseVerification(args.shift());
    if (!flag){
        return message.reply("To judge a nohit use v/real or dq. Or, I guess, the long forms, if you're weird")
    }


    const judge = NohitService.checkJudge(message.guildId, message.author.id);
    const comment = args.join(" ");
    const ver = flag === "Verified";

    parsed.review(flag, message.author.id, comment, null);
    await NohitService.nohitData.submitNohit(message.guildId, parsed);

    if (!ver && !joke){
        joke = !(await NohitService.archiveDQ(message.guildId, parsed));
    }

    const journey = await NohitService.lookupByUser(message.guildId, parsed.UserID, parsed.Difficulty);
    const diff = NohitService.resolveDifficulty(message.guildId, parsed.Difficulty).base;
    const specialBoss = NohitService.resolveBoss(message.guildId, diff, parsed.Boss)?.special;
    if (specialBoss){
        await NohitService.removeCompletedJourney(message.guildId, parsed.ID, diff.bias, true);
        if (judge){
            judge.Prev.unshift(parsed.ID);
        }
        if(ver) {
            let name = diff.name + " " + parsed.Boss;
            if (await ModerationService.roleExists(message.guildId, name)) {
                if (await ModerationService.grantUserRole(message.guildId, journey.UserID, name)) {
                    await message.reply(`Role for ${name} granted!`);
                }
            } else {
                if (await ModerationService.grantUserRole(message.guildId, journey.UserID, parsed.Boss)) {
                    await message.reply(`Role for ${parsed.Boss} granted!`);
                }
            }
        }
        await message.reply(`Nohit **${parsed.ID}** reviewed!`);
    }
    else{
        if (journey.DQ === 0 && journey.Pending === 0 && diff.bosses.length <= journey.V){
            try {
                await DiscordService.removeRole(message.guildId, journey.UserID, "512929151712493588"); // Suffering
                await DiscordService.removeRole(message.guildId, journey.UserID, "512931344968450066"); // Active
                if (!diff.special) { await DiscordService.setRole(message.guildId, journey.UserID, "512936131768221717"); } // Veterans 
            } // On journey completion
            catch (err) { console.log(err) }

            if(!journey.Finished){
                await NohitService.completeJourney(message.guildId, journey);
            }
            const parts = String(journey.Difficulty ?? "").split("-").map(part => part.trim()).filter(Boolean);
            const rolesGiven = [];
            for(const part of parts){
                if(part === diff.name || diff.modifierGivesRole(part)) {
                    if (await ModerationService.grantUserRole(message.guildId, journey.UserID, part)) {
                        rolesGiven.push(part);
                    }
                }
            }
            if(rolesGiven.length > 0) {
                let msg = rolesGrantedList(rolesGiven);
                await message.reply(msg);
            }
            try {
                let member = await ModerationService.getUser(message.guildId, journey.UserID);
                await DiscordService.displayRole(message.guildId, member, parts[0], await ModerationService.getAssignableRoles(message.guildId));
            }
            catch (e){
                console.error(e);
            }
            await NohitService.removeCompletedJourney(message.guildId, journey.ID, diff.bias, false);
        }

        if (await NohitService.lookupReview(message.guildId, parsed.ID)){
            await NohitService.removeReview(message.guildId, parsed.ID);
             await message.reply(`Request **${parsed.ID}** reviewed!`);
        }
        else{
            let next;
            if (judge){
                judge.Prev.unshift(parsed.ID);
                next = await findNext(message.guildId, journey);
                judge.Next = next?.ID;
                await NohitService.userData.saveJudges(message.guildId);
            }

            await message.reply(`Nohit **${parsed.ID} - ${parsed.Boss}** on **${parsed.Difficulty}** reviewed${(!ver && !joke) ? "; DQ added to archive." : "!"}${(next?.ID) ? `\nNext nohit: **${next.ID} - [${next.Boss}](<${next.Url}>)**${
                next.UserComment && next.UserComment != 'No user comment'
                ? `\nUser comment: *"${next.UserComment}"*`
                : ''}` : ""}`);
        }
    }

    const nohitUser = NohitService.userData.getUser(message.guildId, parsed.UserID);
    const titles = await NohitService.awardTitles(message.guildId, nohitUser, parsed.Boss);
    let awards = "";
    if (titles){
        if (titles.length > 1){
            titles[titles.length - 1] = "and " + titles.at(-1);
        }
        awards = `\nTitle${titles.length > 1 ? "s" : ""} unlocked: **${titles.join("**, **")}**!!`
    }

    let review = null;
    try{
        review = await discordMember.send(`**[${parsed.ID}]** ${(ver) ? v : dq} Your **${parsed.Boss}** nohit on **${parsed.Difficulty}** has been ${flag.toLowerCase()} by __${message.author.displayName}__${(ver) ? "!!" : "."} ${judge?.Emoji ?? ":tada:"}${awards}
${(comment.length > 0)
            ? `They also left a comment for you: "${comment}"`
            : "No comment was left."}`);
    }
    catch(e){
        console.log(e);
    }


    parsed.updateId(review?.id);
    await NohitService.nohitData.submitNohit(message.guildId, parsed);
}

async function parseNohit(guild, args, author){
    if (args.length === 0){
        return { missing: true };
    }

    if (!Number.isFinite(Number(args[0]))){
        const judge = NohitService.checkJudge(guild, author);
        if (!judge){
            return { notJudge: true };
        }
        
        const undo = ["u", "undo"];
        if (undo.includes(args[0].toLowerCase())){
            if (judge.Prev.length === 0){
                return { prev: true };
            }
            
            const nohit = await NohitService.lookup(guild, judge.Prev.shift());
            const reviewMessage = nohit.undo(author);
            await NohitService.nohitData.submitNohit(guild, nohit)
            args.shift();
            const apology = args.join(" ");

            return { undone: true, UserID: nohit.UserID, nohitId: nohit.ID, boss: nohit.Boss, reviewMessage, apology, verified: nohit.Verification };
        }



        const nextNohit = await NohitService.lookup(guild, judge.Next);
        if (!nextNohit){
            return { next: true };
        }
        const journey = await NohitService.lookupByUser(guild, nextNohit.UserID, nextNohit.Difficulty);

        const remaining = [];
        for (const id of journey.NohitIDs){
            const nohit = await NohitService.lookup(guild, id);
            if (nohit.Verification === "Pending"){
                remaining.push(nohit);
            }
        }

        /*const random = ["r", "rand", "random"];
        if (random.includes(args[0].toLowerCase())){
            if (remaining.length === 0){
                return { completed: true };
            }
            args.shift();
            return remaining[Math.floor(Math.random() * remaining.length)];
        }*/ // i am in fucking shambles it genuinely randomly verifies or dqs wtf

        const next = ["n", "next"]
        if (next.includes(args[0].toLowerCase())){
            args.shift();                
        }
        const verific = ["v", "verification", "d", "dq", "jdq", "disqualified", "jokedisqualified", "jdisqualified"]
        if (verific.includes(args[0].toLowerCase())){
            if (nextNohit.Verification != "Pending"){
                return await findNext(guild, journey) ?? { completed: true };
            }
            return nextNohit;
        }
        else{
            return { special: true };
        }
    }
    else{
        return await NohitService.lookup(guild, args.shift()) ?? { id: true };
    }
}

async function findNext(guild, journey){
    for (const id of journey.NohitIDs){
        const nohit = await NohitService.lookup(guild, id);
        if (nohit.Verification === "Pending"){
            return nohit;
        }
    }
    return undefined;
}

function parseVerification(key){
    const verify = ["v", "verify", "verified", "real"];
    const dq = ["jdq", "dq", "jokedq", "jokedisqualified", "disqualified", "jdisqualified", "d", "jd", "fake"];
    if (!key){
        return undefined;
    }
    if (verify.includes(key.toLowerCase())){
        return "Verified";
    }
    if (dq.includes(key.toLowerCase())){
        return "Disqualified";
    }
    return undefined;
}

module.exports = {
    run,
    Description
};
