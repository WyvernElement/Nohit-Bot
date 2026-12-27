const getRandomPetPull = require('./gambling');

async function await(message, args, client, user) {
    return message.reply(`${awai()}`);
}

async function awai(){
    return new Object();
}


async function buh(message, args, client, user) {
    return message.reply(user.getResponse("buh"));
}

async function kill(message, args, client, user) {
    let idList = [...message.mentions.users.keys()].toReversed();
    if (idList.length > 0){
        let response = '';
        let target;
        if (idList.some(e => ['549451313553997825', '1233943368426328094'].includes(String(e)))){
            response = `BEGONE WITH YOUR PETTY GAMES.`
            target = user.ID;
            idList = [];
        }
        else {
            target = idList.shift();
        }
        response += `\n\n<@${target}> was OBLITERATED VICIOUSLY!!!!!!!!
<@${target}> was RIPPED LIMB FROM LIMB!!! DESTROYED!!!!!! ANNIHILATED!!!!!! SUPERSATURATED!!!!!!!!!!!! <@${target}> was sent to SUPER HELL!!!!! <@${target}> was REDUCED TO CINDERS!!!!!
DEVASTATED!!!!!! PUPPETED!!!!!!! A LIVING TAPESTRY OF TORMENT!!!!!!! blah blah blah IRRADIATED!!!!!!!!!!!!!!!!!!!!!!!!! did i mention DESTROYED!!!!!! already? okay good
BRUTALLY EXSANGUINATED!!!!! turned into LONG- oh thats gross ew STRINGS WERE CUT!!!!!! TORMENTED BY UNFATHOMABLE GRIEF!!!!!!!! MASSACRED BY ILLUSIONS!!!!!!!!!!!!! met THE HORSE!!!!!!!!!!!!!!!!!!!!!!
stubbed their TOE!!! titrated into a FINE POWDER!!!!! made into a VERY LOVELY COAT RACK!!!
SHOVED INTO A HYDRAULIC PRESS! TWICE!!

<@${target}> was FORCED TO NOHIT BOSS RUSH!!!!!!!`;

        if (idList.length > 0){
            response += `\n\n\n\n\n\n oh right and<@${idList.join("> <@")}> you${idList.length > 1 ? ' guys' : ''} too`;
        }

        return message.reply(response);
    }
}

async function ghouls(message, args, client, user){
    return message.reply("Oh, how spooky! There are **GHOULS** in your house! No, I didn't put them there, stop asking");
}

async function e(message, args, client, user){
    return message.reply("empyarel")
}

async function empyreal(message, args, client, user){
    return message.reply(`If you want the Empyreal role, you'll need to install an older version of Calamity for access to the future bosses
Head to this drive link for the download: [h](https://drive.google.com/open?id=1Bf6E8N4I5DohMs1HLsA2R3IVV9JJbXoH)[ttps://drive.google.com/open?id=1Bf6E8N4I5DohMs1HLsA2R3IVV9JJbXoH](<https://youtu.be/dQw4w9WgXcQ>)`)
}

async function dq(message){
    return message.reply("Well, if you insist!");
}

async function meow(message){
    return message.reply("there are cats in your walls");
}

async function fargo(message){
    return message.reply("<a:fargo:1583887919628947576>");
}
async function calamity(message){
    return message.reply("<a:calamity:1583888721319821372>");
}

async function death(message){
    return message.reply("it's like... some king of... posmrotal");
}

async function fallgod(message){
    return message.reply("Cute. Unfortunately, that won't work. You cannot escape me.");
}

async function cit(message){
    return message.reply("https://tenor.com/view/mega-shark-versus-giant-octopus-gif-11543346");
}

async function woof(message){
    return message.reply("https://cdn.discordapp.com/attachments/1584439650389331968/1585324133623795782/PXL_20260605_040531495.jpg?ex=6b2d3fa7&is=6b2bee27&hm=41459cddcb4c70354ab58381b85964b97d46476346500c53d3662b7fc2017bbb&");
}

async function que(message){
    return message.reply(`**__Members awaiting execution:__**
1. reddj`);
}

async function gamble(message, args, client, user){
    const day = (new Date()).getDate();
    if (user.ResponseTable.get('date') != day){
        user.ResponseTable.set('date', day);
        const {stars, rarity, name, url} = getRandomPetPull();
        return message.reply({
            content: `A command that allows you to glimpse NEVER-BEFORE SEEN\\*, EXCLUSIVE\\* images of our lovely staff members' pets!\n
Your pull: ${stars}\n**__${rarity}__**\n*"${name}"*\n\n
-# *\*Images provided are not exclusive and may have been seen before.*`,
            files: [`${url}`]
        })
    }
}

module.exports = {
    await,
    buh,
    kill,
    ghouls,
    e,
    empyreal,
    dq,
    meow,
    fargo,
    calamity,
    death,
    fallgod,
    cit,
    woof,
    que,
    //gamble
};
