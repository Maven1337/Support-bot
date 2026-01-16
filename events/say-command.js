const Discord = require("discord.js");
const fs = require("fs");

module.exports = {
    name: 'say-command',
    async execute(message, client) {
        // Ignore bot messages
        if (message.author.bot) return;
        
        // Only process in guild channels
        if (!message.guild) return;
        
        // Check if this is a staff ticket channel
        const relaySystem = client.relaySystem;
        if (!relaySystem) return;
        
        const channelPair = relaySystem.channelData.ticket_pairs[message.channel.id];
        if (!channelPair) return;
        
        // Check if this is the staff channel (not user channel)
        if (message.channel.id !== channelPair.staff_channel) return;
        
        // Check if user has staff role
        const config = require("../json/config.ticket.json");
        const staffRole = message.guild.roles.cache.get(config.config_principais.cargo_staff);
        if (!staffRole) return;
        
        const member = message.guild.members.cache.get(message.author.id);
        if (!member || !member.roles.cache.has(staffRole.id)) return;
        
        // Check if message starts with .say
        if (!message.content.startsWith('.say ')) return;
        
        // Extract the message content after .say
        const sayContent = message.content.slice(5).trim(); // Remove '.say ' prefix
        
        if (!sayContent) {
            message.reply({
                content: "❌ Please provide a message to send. Usage: `.say your message here`",
                flags: [Discord.MessageFlags.Ephemeral]
            });
            return;
        }
        
        try {
            // Get the user channel
            const userChannelId = channelPair.user_channel;
            const userChannel = await client.channels.fetch(userChannelId);
            
            if (!userChannel) {
                message.reply({
                    content: "❌ Could not find user channel",
                    flags: [Discord.MessageFlags.Ephemeral]
                });
                return;
            }
            
            // Send the message to user channel
            await userChannel.send({
                embeds: [
                    new Discord.EmbedBuilder()
                        .setAuthor({
                            name: message.member ? message.member.displayName : message.author.username,
                            iconURL: message.author.displayAvatarURL()
                        })
                        .setDescription(sayContent)
                        .setColor('#00ff00')
                        .setTimestamp()
                ]
            });
            
            // Confirm to staff member
            message.react('✅');
            
            // Optionally delete the .say command message
            // await message.delete();
            
        } catch (error) {
            console.error('Error sending .say message:', error);
            message.reply({
                content: `❌ Failed to send message: ${error.message}`,
                flags: [Discord.MessageFlags.Ephemeral]
            });
        }
    }
};