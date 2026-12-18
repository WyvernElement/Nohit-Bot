const NohitService = require("../../service/NohitService.js");

const Description = "Determines whether or not a completed journey (or nohit of a specific boss) on the given difficulty appears in the misc queue.";

async function run(message, args, client, user) {
    if (args.length === 0) {
        return message.reply("Usage: `!togglemisc <difficulty>` OR `!togglemisc <difficulty> <boss> <emoji>`.\nThe emoji is only necessary if a boss is being moved from non-special to special, not the other way around.\nIf using an emoji from an external server, use the format <:name|:id> to ensure it doesn't wrongly embed and lose info on submission.\nExample: `!togglemisc Empyreal`, `!tm d br`");
    }
    const parsed = NohitService.resolveDifficulty(message.guildId, args[0])?.base;
    if (!parsed) {
        return message.reply("Usage: `!togglemisc <difficulty>` OR `!togglemisc <difficulty> <boss> <emoji>`.\nThe emoji is only necessary if a boss is being moved from non-special to special, not the other way around.\nIf using an emoji from an external server, use the format <:name|:id> to ensure it doesn't wrongly embed and lose info on submission.\nExample: `!togglemisc Empyreal`, `!tm d br`");
    }
    const pboss = NohitService.resolveBoss(message.guildId, parsed, args[1]);
    const emoji = args[2]?.replace("|", "");

    let sp;
    if (pboss){
        pboss.special = !pboss.special
        if (pboss.special){
            if (!emoji){
                return message.reply("Usage: `!togglemisc <difficulty>` OR `!togglemisc <difficulty> <boss> <emoji>`.\nThe emoji is only necessary if a boss is being moved from non-special to special, not the other way around.\nIf using an emoji from an external server, use the format <:name|:id> to ensure it doesn't wrongly embed and lose info on submission.\nExample: `!togglemisc Empyreal`, `!tm d br`");
            }
            const boss = parsed.bosses.splice(parsed.bosses.indexOf(pboss), 1)[0];
            boss.emoji = emoji;
            parsed.specialBosses.push(boss);
            sp = true;
        }
        else{
            const boss = parsed.specialBosses.splice(parsed.specialBosses.indexOf(pboss), 1)[0];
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
        return message.reply(`${pboss ? parsed.name + ' mode ' : ""}${pboss ? pboss.textName : parsed.name}${pboss ? ' ' + emoji : ""} is now special, and not in a good way.`);
    }
    return message.reply(`${pboss ? parsed.name + ' mode ' : ""}${pboss ? pboss.textName : parsed.name} is no longer aberrant! Hooray for the status quo!`);
}

module.exports = {
    run,
    Description
};
