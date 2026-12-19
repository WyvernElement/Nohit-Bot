const NohitService = require("../../service/NohitService.js");

const Description = "Allows you to edit the progression order as well as add custom image icons for any boss.";

async function parseAddBossArgs(guild, args) {
    if (args.length < 2) {
        return undefined;
    }
    
    let boss;
    let toModify = [];
    let i = 0;
    for (const arg of args){
        i++;
        const difficulty = NohitService.resolveDifficulty(guild, arg)?.base
        if (!difficulty){
            boss = await NohitService.findBoss(guild, arg);
            if (!boss){
                return undefined;
            }
            break;
        }
        else{
            toModify.push(difficulty);
        }
    }

    if (toModify.length === 0){
        toModify = (await NohitService.nohitData.getDifficulties(guild)).values();
    }
    args = args.slice(i);

    const flag = Number.isFinite(Number(args[0]));
    const newOrder = flag ? Number(args[0]) : undefined;
    if (flag){
        args.shift();
    }
    const iconUrls = args;

    if (!boss || (newOrder === undefined && iconUrls.length === 0)){
        return undefined;
    }
    return { toModify, boss, newOrder, iconUrls };
}

async function run(message, args, client, user) {
    const parsed = await parseAddBossArgs(message.guildId, args);
    
    if (parsed === undefined) {
        return message.reply(
            "Usage: `!modifyboss <difficulties (optional)> <boss> <new progression value (optional)> <icon urls (optional)>`\nIf no difficulties are provided, every difficulty this boss is a part of will be edited.\nIf an icon url is supplied that has already been provided, it will be removed from the bot.\nExample: `!modifyboss KingSlime 100 https... https... https...` or `!mb i d r m ks 0`"
        );
    }

    const result = [];
    for (const diff of parsed.toModify){
        const exists = NohitService.resolveBoss(message.guildId, diff, parsed.boss);
        if (exists){
            result.push((await NohitService.modifyBoss(message.guildId, diff, exists, parsed.newOrder, parsed.iconUrls))?.fail ?? diff.name);
        }
    }

    if (result.some(e => e === true)) {
        return message.reply(
            "That boss could not be modified. I don't know why, honest."
        );
    }

    return message.reply(
        `Modified **${parsed.boss}** on ${result.join(", ")} => ${parsed.newOrder ?? ''}${parsed.iconUrls.length > 0 ? '\n<' + parsed.iconUrls.join(">,\n<") + '>' : ''}.`
    );
}

module.exports = {
    run,
    Description
};
