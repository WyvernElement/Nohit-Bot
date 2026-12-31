const { getJourneyAndReply, parseForKeywords } = require("../discord/argument_util");
const NohitService = require("../service/NohitService");

const Description = "Allows you to set a playlist for a given journey.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!playlist <id OR difficulty> <playlist link>`\nAccepts playlists from YouTube and Bilibili.\nExample: `!playlist 1021 https://youtube.com/playlist?list=RDijJ15c8dzdo&playnext=1`");
    }
    const acceptedLinks = ["https://youtu.be/", "https://www.youtube.com/", "https://youtube.com"]; // unsure if bilibili has playlists, I don't use it



    const parsed = parseForKeywords(message.guildId, args, true);
    let journey;
    if (parsed.num){
        journey = await NohitService.lookupJourney(message.guildId, parsed.num)
        if (!journey){
            return message.reply(user.getResponse("lfn", "journey"));
        }
    }
    else{
        if (!parsed.Diff){
            return message.reply(user.getResponse("lfd"));
        }
        if (parsed.ID && parsed.ID != message.author.id){
            return message.reply(user.getResponse("lfsnarky"));
        }
        journey = await NohitService.lookupByUser(message.guildId, message.author.id, parsed.Diff);
        if (!journey){
            if (parsed.DiffObj){
                journey = await NohitService.createJourney(message.guildId, user.ID, parsed.Diff);
                user.addJourney(parsed.Diff, journey.ID);
                await NohitService.userData.updateUser(message.guildId, user.ID, user);
                console.log(journey);
            }
            else{
                return message.reply(user.getResponse("jfnull", "You haven't"));
            }
        }
    }
    if (journey.UserID != message.author.id){
        return message.reply(user.getResponse("lfu", "journey"));
    }
    if (journey.Difficulty === 'Deleted' && journey.UserID === 0){
        return message.reply(user.getResponse("d", "journey"));
    }

    if (!args[0]){
        await NohitService.setPlaylist(message.guildId, journey, undefined);
        return message.reply("Playlist removed!");
    }

    for (const link of acceptedLinks){
        if (args[0].startsWith(link)){
            await NohitService.setPlaylist(message.guildId, journey, args[0]);
            return message.reply("Playlist set!");
        }
    }
    return message.reply("What kind of link even is that? I've never seen it before.");
}

module.exports = {
    run,
    Description
}