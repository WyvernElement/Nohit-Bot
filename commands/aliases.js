const {MessageFlags} = require('discord.js');
const { buildAliasesEmbeds, pageButtons } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const Description = "Fetches a list of all currently accepted boss aliases for a specified difficulty.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Hey! Unfortunately, due to the number of potential aliases, we've decided to split them up by difficulty. Don't worry; aliases will of course work across difficulties!");
    }

    const parsed = await NohitService.resolveDifficulty(message.guildId, args.join("-"));
    if (!parsed){
        return message.reply("Couldn't quite get that, try again please.");
    }

    const embeds = await buildAliasesEmbeds(parsed, NohitService.nohitData.aliases.get(message.guildId));
    if(embeds.length === 0){
        return message.reply("No bosses found on that difficulty!");
    }
    let page = 0;

    const reply = await message.reply({
        embeds : [embeds[page]],
        components: [await pageButtons(page, embeds.length, 'alias')]
    });

    const collector = reply.createMessageComponentCollector({time : 180 * 1000});

    collector.on("collect", async (interaction) => {
        if(interaction.user.id !== message.author.id){
            return interaction.reply({
                content: "You did not run this command so you cannot change pages.",
                flags: MessageFlags.Ephemeral
            });
        }

        if(interaction.customId === "alias:next") page++;
        if(interaction.customId === "alias:back") page--;

        await interaction.update({
            embeds : [embeds[page]],
            components: [await pageButtons(page, embeds.length, 'alias')]
        });
    })
    
    collector.on("end", async() => {
        await reply.edit({
            components: []
        }).catch(() => {});
    })
}

module.exports = {
    run,
    Description
}