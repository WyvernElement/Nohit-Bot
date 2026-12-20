const Description = "Returns a link to the nohit rules and guidelines document.";

async function run(message, args, client, user){
    return message.reply(user.getResponse("doc"));
}

module.exports = {
    run,
    Description
}
