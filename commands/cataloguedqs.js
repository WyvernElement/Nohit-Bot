const NohitService = require("../service/NohitService.js");
const {buildCatalogueEmbed} = require("../discord/embed_builder.js");
const {parseForKeywords} = require("../discord/argument_util.js");

const Description = "Fetches a list of the most recent disqualified nohits for a specific boss on a specific difficulty.";

async function run(message, args, client, user){
    if (args.length === 0){
        if (Math.random() < 0.25){
            return message.reply(":cat:");
        }
        return message.reply(
            "Usage: `!cataloguedqs <difficulty> <boss> <count (optional)>` — one word per field, no spaces.\nExample: `!cataloguedqs death KingSlime 10`"
        );
    }

    const parsed = parseForKeywords(message.guildId, args);
    
    if (!parsed.Diff){
        return message.reply(user.getResponse("lfd"));
    }
    if (!parsed.Boss){
        return message.reply(user.getResponse("nfb"));
    }

    parsed.num = (parsed.num > 25) ? 25 : (parsed.num < 5) ? 5 : parsed.num ?? 5;
    const catalogueData = await NohitService.catalogueDQs(message.guildId, parsed.Diff, parsed.Boss.name, parsed.num);

    if(!catalogueData || catalogueData.length === 0){
        return message.reply(user.getResponse("dqfnull"));
    }

    const replyPayload = await buildCatalogueEmbed(message.guildId, catalogueData, false, true);

    return message.reply({
        embeds: [replyPayload]
    });
}
module.exports = {
    run,
    Description
};