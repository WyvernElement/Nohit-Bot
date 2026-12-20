const NohitService = require("../../service/NohitService.js");

const Description = "Determines whether or not a completed journey (or nohit of a specific boss) on the given difficulty appears in the misc queue.";

async function run(message, args, client, user) {
    if (args.length === 0) {
        return message.reply("Usage: `!togglemisc <difficulty>` OR `!togglemisc <difficulty> <boss> <emoji>`.\nThe emoji is only necessary if a boss is being moved from non-special to special, not the other way around.\nIf using an emoji from an external server, use the format <:name|:id> to ensure it doesn't wrongly embed and lose info on submission.\nExample: `!togglemisc Empyreal`, `!tm d br`");
    }
    const parsed = NohitService.resolveDifficulty(message.guildId, args[0])?.base;
    if (!parsed) {
        return message.reply("Couldn't find that difficulty.");
    }
    const pboss = NohitService.resolveBoss(message.guildId, parsed, args[1]);
    if (args.length > 1 && !pboss){
        return message.reply("Couldn't find that boss.");
    }
    const emoji = args[2]?.replace("|", "");

    let sp;
    if (pboss){
        if (!pboss.special){ 
            if (!emoji){
                return message.reply("No emoji provided!");
            }
            const boss = parsed.bosses.splice(parsed.bosses.indexOf(pboss), 1)[0];
            boss.special = true; 
            boss.emoji = emoji;
            parsed.specialBosses.push(boss); // this shit all works???? huhhhh
            sp = true;
        }
        else{
            const boss = parsed.specialBosses.splice(parsed.specialBosses.indexOf(pboss), 1)[0];
            boss.special = false;
            boss.emoji = undefined;
            parsed.bosses.push(boss);
            sp = false;
        }
    }
    else{
        parsed.toggleSpecial();
    }
    await NohitService.nohitData.saveDifficulties(message.guildId);
    if ((sp != undefined && sp) || (sp === undefined && parsed.special)){
        return message.reply(`**\`${pboss ? parsed.name + ' mode ' : ""}${pboss ? pboss.textName : parsed.name}\`${pboss ? ' ' + emoji : ""} is now special, and not in a good way.**`);
    }
    return message.reply(`**\`${pboss ? parsed.name + ' mode ' : ""}${pboss ? pboss.textName : parsed.name}\`is no longer aberrant! Hooray for the status quo!**`);
}

module.exports = {
    run,
    Description
};
