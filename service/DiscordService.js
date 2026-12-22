require("discord.js");

class DiscordService{

    constructor(){
        this.client = null;
    }

    setClient(client){
        this.client = client;
    }

    async getMember(userId){
        return await this.client.users.fetch(userId);
    }

    async getDM(userId){
        const member = await this.getMember(userId);
        return await member.createDM();
    }

    async getDisplayName(userId, guildId){
        let member = null;
        try {
            const guild = await this.client.guilds.fetch(guildId);
            member = await guild.members.fetch(userId);
        }
        catch (e) {
            try {
                member = await this.client.users.fetch(userId);
            }
            catch (e) {
                return "Deleted User";
            }
        }
        return member.nickname ?? member.displayName;
    }

    async getProfilePicture(userId, guildId, size){
        let member = null;
        try {
            const guild = await this.client.guilds.fetch(guildId);
            member = await guild.members.fetch(userId);
        } catch (e) {
            try {
                member = await this.client.users.fetch(userId);
            }
            catch (e) {
                return "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYYQq56Kpdj4mo8HZUdF4nX4kmtNSTSEHAwQBbaUESTdaP41Zms5kBAqnr&s=10";
            }
        }
        return member.displayAvatarURL({dynamic: true, size: size});
    }

    async sendMessageInChannel(message, channelId, embed){
        try {
            const channel = await this.client.channels.fetch(channelId);
            return await channel.send({
                content: message,
                embeds: embed
            });
        }
        catch (e) {
            console.log(e);
        }
    }

    async sendFileInChannel(channelId, file){
        try {
            const channel = await this.client.channels.fetch(channelId);
            return await channel.send({
                files: file
            });
        } catch (e) {
            console.log(e);
        }
    }

    async editMessage(message, newMessage){
        try {
            await message.edit(newMessage);
        } catch (e) {
            console.log(e);
        }
    }

    async findDirectMessage(userId, content){
        try {
            const channel = await this.getDM(userId);
            const messages = await channel.messages.fetch({limit: 100, cache: false});
            const msg = messages.find((msg) => msg.content.includes(content));
            return msg;
        } catch(e){
            console.log(e);
        }
    }


    async deleteMessageInChannel(channelId, messageId){
        try {
            const channel = await this.client.channels.fetch(channelId);
            const message = await channel.messages.fetch(messageId);
            await message.delete();
        }
        catch (e){
            console.log(e);
        }
    }

    async editMessageInChannel(channelId, messageId, edit){
       try {
           const channel = await this.client.channels.fetch(channelId);
           const message = await channel.messages.fetch(messageId);
           return message.edit(edit);
       }
       catch (e){
           console.log(e);
       }
    }

    async setRole(guildId, userId, roleId){
        try {
            const guild = await this.client.guilds.fetch(guildId);
            const user = await guild.members.fetch(userId);
            const role = await guild.roles.fetch(roleId);
            if (!user.roles.cache.has(roleId)) {
                await user.roles.add(role);
            }
        } catch (e) {
            console.log(e);
        }
    }

    async removeRole(guildId, userId, roleId){
        try {
            const guild = await this.client.guilds.fetch(guildId);
            const user = await guild.members.fetch(userId);
            const role = await guild.roles.fetch(roleId);
            if (user.roles.cache.has(roleId)) {
                await user.roles.remove(role);
            }
        }
        catch (e){
            console.log(e);
        }
    }

    async checkRole(guildId, userId, roleId){
        try {
            const guild = await this.client.guilds.fetch(guildId);
            const user = await guild.members.fetch(userId);
            return user.roles.cache.has(roleId);
        }
        catch (e){
            console.log(`ERROR: Member ${userId} no longer in this server.`);
        }
    }

    async displayRole(guildId, user, difficulty, rolesList){
        try {
            const selected = rolesList?.get(difficulty);
            if (!selected) {
                return false;
            }

            await this.removeRole(guildId, user.ID, selected.base);
            await this.setRole(guildId, user.ID, selected.display);

            for (const role of user.roles ?? []) {
                const entry = rolesList.get(role);
                if (!entry) {
                    continue;
                }
                if (role !== difficulty) {
                    await this.removeRole(guildId, user.ID, entry.display);
                    await this.setRole(guildId, user.ID, entry.base);
                } else {
                    await this.removeRole(guildId, user.ID, entry.base);
                    await this.setRole(guildId, user.ID, entry.display);
                }
            }
            return true;
        }
        catch (e){
            console.log(e);
        }
    }
}
module.exports = new DiscordService();