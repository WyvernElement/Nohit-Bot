const NohitService = require("../../service/NohitService.js");

function parseAddBossArgs(guild, args) {
    if (args.length < 3) {
        return undefined;
    }

    const difficulty = NohitService.resolveDifficulty(guild, args.shift())?.base
    const boss = NohitService.resolveBoss(guild, difficulty, args.shift())

    const flag = Number.isFinite(Number(args[0]));
    const newOrder = flag ? Number(args[0]) : undefined;
    if (flag){
        args.shift();
    }
    const iconUrls = args;

    if (!difficulty || !boss || (!newOrder && iconUrls.length === 0)){
        return undefined;
    }
    return { difficulty, boss, newOrder, iconUrls };
}

async function run(message, args, client, user) {
    const parsed = parseAddBossArgs(message.guildId, args);
    if (!parsed) {
        return message.reply(
            "Usage: `!modifyboss <difficulty> <boss> <new progression value (optional)> <icon urls (optional)>`\nIf an icon url is supplied that has already been provided, it will be removed from the bot.\nExample: `!modifyboss KingSlime 100 https... https... https...`"
        );
    }

    const result = await NohitService.modifyBoss(message.guildId, parsed.difficulty, parsed.boss, parsed.newOrder, parsed.iconUrls);

    if (result?.fail) {
        return message.reply(
            "That boss could not be modified. I don't know why, honest."
        );
    }

    return message.reply(
        `Modified **${parsed.boss.textName}** => ${parsed.newOrder ?? ''}${parsed.iconUrls.length > 0 ? '\n<' + parsed.iconUrls.join(">,\n<") + '>' : ''}.`
    );
}

module.exports = {
    run,
};
