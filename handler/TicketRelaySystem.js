const Discord = require('discord.js');
const fs = require('fs');

class TicketRelaySystem {
    constructor(client) {
        this.client = client;
        this.channelsFile = './json/ticket_channels.json';
        this.loadChannels();
    }

    loadChannels() {
        try {
            const data = fs.readFileSync(this.channelsFile, 'utf8');
            this.channelData = JSON.parse(data);
        } catch (error) {
            console.error('Error loading channel data:', error);
            this.channelData = { ticket_pairs: {}, message_tracking: {} };
        }
    }

    saveChannels() {
        try {
            fs.writeFileSync(this.channelsFile, JSON.stringify(this.channelData, null, 2));
        } catch (error) {
            console.error('Error saving channel data:', error);
        }
    }

    // Create paired channels for a new ticket
    async createTicketChannels(guild, user, ticketCode) {
        try {
            const config = require('../json/config.ticket.json');
            
            // Validate staff role exists
            const staffRoleId = config.config_principais.cargo_staff;
            const staffRole = guild.roles.cache.get(staffRoleId);
            
            if (!staffRole) {
                throw new Error(`Staff role with ID ${staffRoleId} not found in guild. Please check your configuration.`);
            }
            
            // Validate categories exist (optional - create channels without categories if not found)
            const userCategory = guild.channels.cache.get(config.config_principais.category_ticket);
            const staffCategory = guild.channels.cache.get(config.config_principais.staff_category);
            
            // Log warnings if categories not found but continue
            if (!userCategory) {
                console.warn(`⚠️ User category with ID ${config.config_principais.category_ticket} not found. Creating channel without category.`);
            }
            
            if (!staffCategory) {
                console.warn(`⚠️ Staff category with ID ${config.config_principais.staff_category} not found. Creating channel without category.`);
            }
            
            console.log(`Creating ticket channels for user: ${user.tag}`);
            console.log(`Using staff role: ${staffRole.name} (${staffRole.id})`);
            console.log(`User category: ${userCategory.name} (${userCategory.id})`);
            console.log(`Staff category: ${staffCategory.name} (${staffCategory.id})`);
            
            // Create user channel (invisible to staff, read-only for user) in user category (if exists)
            const userChannelOptions = {
                name: `🎫-user-${user.username}-${ticketCode}`,
                type: Discord.ChannelType.GuildText,
                topic: `User ticket channel for ${user.tag} | Ticket: ${ticketCode}`,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: [Discord.PermissionFlagsBits.ViewChannel]
                    },
                    {
                        id: user.id,
                        allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.ReadMessageHistory
                        ],
                        deny: [Discord.PermissionFlagsBits.SendMessages]
                    }
                    // Staff role removed - user channels are now invisible to staff
                ]
            };
            
            // Add parent category if it exists
            if (userCategory) {
                userChannelOptions.parent = userCategory.id;
            }
            
            const userChannel = await guild.channels.create(userChannelOptions);

            // Create staff channel (staff only) in staff category (if exists)
            const staffChannelOptions = {
                name: `🎫-staff-${user.username}-${ticketCode}`,
                type: Discord.ChannelType.GuildText,
                topic: `Staff ticket channel for ${user.tag} | Ticket: ${ticketCode}`,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: [Discord.PermissionFlagsBits.ViewChannel]
                    },
                    {
                        id: staffRole.id,
                        allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.SendMessages,
                            Discord.PermissionFlagsBits.ReadMessageHistory
                        ]
                    }
                ]
            };
            
            // Add parent category if it exists
            if (staffCategory) {
                staffChannelOptions.parent = staffCategory.id;
            }
            
            const staffChannel = await guild.channels.create(staffChannelOptions);

            // Store channel pairing
            this.channelData.ticket_pairs[userChannel.id] = {
                user_channel: userChannel.id,
                staff_channel: staffChannel.id,
                user_id: user.id,
                ticket_code: ticketCode,
                created_at: new Date().toISOString()
            };

            this.channelData.ticket_pairs[staffChannel.id] = {
                user_channel: userChannel.id,
                staff_channel: staffChannel.id,
                user_id: user.id,
                ticket_code: ticketCode,
                created_at: new Date().toISOString()
            };

            this.saveChannels();

            // Send welcome messages
            await this.sendWelcomeMessages(userChannel, staffChannel, user, ticketCode);

            return { userChannel, staffChannel };
        } catch (error) {
            console.error('Error creating ticket channels:', error);
            throw error;
        }
    }

    async sendWelcomeMessages(userChannel, staffChannel, user, ticketCode) {
        try {
            // Welcome message for user
            await userChannel.send({
                embeds: [
                    new Discord.EmbedBuilder()
                        .setTitle('🎫 Ticket Created Successfully!')
                        .setDescription(`Hello ${user}!

Your ticket \`${ticketCode}\` has been created.

**How this works:**
• Type your messages in this channel
• Staff will respond in their private channel
• All messages are automatically forwarded between channels
• You'll see staff responses appear here

Please describe your issue below:`)
                        .setColor('#00ff00')
                        .setTimestamp()
                ],
                components: [
                    new Discord.ActionRowBuilder()
                        .addComponents(
                            new Discord.ButtonBuilder()
                                .setCustomId('user_close_ticket')
                                .setLabel('Close Ticket')
                                .setStyle(Discord.ButtonStyle.Danger)
                        )
                ]
            });

            // Notification for staff
            await staffChannel.send({
                content: `<@&${require('../json/config.ticket.json').config_principais.cargo_staff}>`,
                embeds: [
                    new Discord.EmbedBuilder()
                        .setTitle('🎫 New Ticket Created!')
                        .setDescription(`**User:** ${user}
**Ticket Code:** \`${ticketCode}\`
**User ID:** ${user.id}

**Instructions:**
• User messages will appear here automatically
• Reply in this channel to communicate with the user
• Use ticket management buttons for actions`)
                        .setColor('#0099ff')
                        .setTimestamp()
                ],
                components: [
                    new Discord.ActionRowBuilder()
                        .addComponents(
                            new Discord.ButtonBuilder()
                                .setCustomId('claim_ticket')
                                .setLabel('Claim Ticket')
                                .setStyle(Discord.ButtonStyle.Primary),
                            new Discord.ButtonBuilder()
                                .setCustomId('close_ticket')
                                .setLabel('Close Ticket')
                                .setStyle(Discord.ButtonStyle.Danger)
                        )
                ]
            });
        } catch (error) {
            console.error('Error sending welcome messages:', error);
        }
    }

    // Check if a channel is part of a ticket pair
    isTicketChannel(channelId) {
        return this.channelData.ticket_pairs[channelId] !== undefined;
    }

    // Get the paired channel
    getPairedChannel(channelId) {
        const pair = this.channelData.ticket_pairs[channelId];
        if (!pair) return null;
        
        // Return the opposite channel
        if (channelId === pair.user_channel) {
            return pair.staff_channel;
        } else {
            return pair.user_channel;
        }
    }

    // Forward message from one channel to its pair
    async forwardMessage(sourceMessage, targetChannelId, senderType) {
        try {
            // Prevent duplicate forwarding of the same message
            if (this.channelData.message_tracking[sourceMessage.id]) {
                return null;
            }
            
            const targetChannel = await this.client.channels.fetch(targetChannelId);
            if (!targetChannel) return;

            const config = require('../json/config.ticket.json');
            
            // Handle user messages with webhooks (appear as real user)
            if (senderType === 'user') {
                const user = await this.client.users.fetch(sourceMessage.author.id).catch(() => sourceMessage.author);
                
                // Get or create webhook for this user
                let webhook = await this.getOrCreateWebhook(targetChannel, user);
                
                if (webhook) {
                    // Send message via webhook (appears as user)
                    let messageContent = sourceMessage.content || '';
                    
                    // Handle attachments
                    let files = [];
                    if (sourceMessage.attachments.size > 0) {
                        for (const [_, attachment] of sourceMessage.attachments) {
                            files.push(attachment.url);
                        }
                    }
                    
                    const sentMessage = await webhook.send({
                        content: messageContent,
                        username: user.username,
                        avatarURL: user.displayAvatarURL({ dynamic: true, size: 256 }),
                        files: files.length > 0 ? files : undefined,
                        allowedMentions: { parse: [] }
                    });
                    
                    // Track the message
                    this.channelData.message_tracking[sourceMessage.id] = {
                        original_channel: sourceMessage.channel.id,
                        forwarded_message: sentMessage.id,
                        target_channel: targetChannelId,
                        timestamp: new Date().toISOString(),
                        via_webhook: true
                    };
                    
                    this.saveChannels();
                    return sentMessage;
                }
            }
            
            // Handle staff messages normally (as bot with "Support" name)
            if (senderType === 'staff') {
                let messageContent = sourceMessage.content || '';
                
                // Handle attachments
                if (sourceMessage.attachments.size > 0) {
                    sourceMessage.attachments.forEach(attachment => {
                        messageContent += `\n${attachment.url}`;
                    });
                }

                const sentMessage = await targetChannel.send({
                    content: `**Support:** ${messageContent}`,
                    allowedMentions: { parse: [] }
                });
                
                // Track the message
                this.channelData.message_tracking[sourceMessage.id] = {
                    original_channel: sourceMessage.channel.id,
                    forwarded_message: sentMessage.id,
                    target_channel: targetChannelId,
                    timestamp: new Date().toISOString(),
                    via_webhook: false
                };
                
                this.saveChannels();
                return sentMessage;
            }

            // Track message relationship
            this.channelData.message_tracking[sourceMessage.id] = {
                original_channel: sourceMessage.channel.id,
                forwarded_message: sentMessage.id,
                target_channel: targetChannelId,
                timestamp: new Date().toISOString()
            };

            this.saveChannels();
            
            return sentMessage;
        } catch (error) {
            console.error('Error forwarding message:', error);
            return null;
        }
    }

    // Get or create webhook for a user in a channel
    async getOrCreateWebhook(channel, user) {
        try {
            // Check if webhook already exists for this user in this channel
            const webhooks = await channel.fetchWebhooks();
            let webhook = webhooks.find(wh => wh.name === `ticket-${user.id}`);
            
            if (!webhook) {
                // Create new webhook
                webhook = await channel.createWebhook({
                    name: `ticket-${user.id}`,
                    avatar: user.displayAvatarURL({ dynamic: true, size: 256 })
                });
                console.log(`Created webhook for user ${user.tag} in channel ${channel.id}`);
            }
            
            return webhook;
        } catch (error) {
            console.error('Error managing webhook:', error);
            return null;
        }
    }
    
    // Helper method to find ticket pair by either channel ID
    findTicketPairByChannelId(channelId) {
        // Direct lookup first
        if (this.channelData.ticket_pairs[channelId]) {
            return this.channelData.ticket_pairs[channelId];
        }
        
        // Search through all pairs to find matching user_channel or staff_channel
        for (const [key, pair] of Object.entries(this.channelData.ticket_pairs)) {
            if (pair.user_channel === channelId || pair.staff_channel === channelId) {
                return pair;
            }
        }
        
        return null;
    }

    // Collect ticket conversation transcript (only messages user actually saw)
    async collectTicketTranscript(pair, closedBy = 'unknown') {
        try {
            console.log(`Collecting transcript for ticket ${pair.ticket_code}`);
            
            const userChannel = await this.client.channels.fetch(pair.user_channel);
            
            if (!userChannel) {
                console.log('Could not fetch user channel for transcript');
                return null;
            }
            
            // Fetch only messages from user's channel (these are what user actually saw)
            // This includes:
            // 1. Original user messages
            // 2. Forwarded staff responses (prefixed with "Support:")
            // 3. Ticket reason message
            // 4. Welcome message
            const userMessages = await userChannel.messages.fetch({ limit: 100 });
            
            // Sort messages by timestamp
            const sortedMessages = [...userMessages.values()]
                .sort((a, b) => a.createdTimestamp - b.createdTimestamp);
            
            // Format transcript
            let transcript = `**🎫 Ticket Transcript - ${pair.ticket_code}**
**User:** <@${pair.user_id}>
**Created:** ${new Date(pair.created_at).toLocaleString()}
**Closed:** ${new Date().toLocaleString()}
**Closed By:** ${closedBy}

--- CONVERSATION (Messages User Actually Saw) ---

`;
            
            for (const message of sortedMessages) {
                const timestamp = new Date(message.createdTimestamp).toLocaleString();
                
                // Determine message type for proper labeling
                let messageType = '';
                let authorName = '';
                
                if (message.author.bot && message.content?.startsWith('**Support:**')) {
                    // Forwarded staff message
                    messageType = '[STAFF RESPONSE]';
                    authorName = 'Support Team';
                } else if (message.webhookId) {
                    // User message sent via webhook
                    messageType = '[YOUR MESSAGE]';
                    authorName = message.author.username;
                } else if (message.author.bot) {
                    // Bot/system messages (welcome, ticket reason, etc.)
                    if (message.embeds?.length > 0) {
                        messageType = '[SYSTEM]';
                        authorName = 'Ticket System';
                    } else {
                        messageType = '[BOT]';
                        authorName = message.author.username;
                    }
                } else {
                    // Direct user message (shouldn't happen in normal flow)
                    messageType = '[YOUR MESSAGE]';
                    authorName = message.author.tag;
                }
                
                // Extract content (remove Support prefix for cleaner display)
                let content = message.content || '(no content)';
                if (content.startsWith('**Support:**')) {
                    content = content.substring(11).trim(); // Remove "**Support:** " prefix
                }
                
                transcript += `[${timestamp}] ${messageType} ${authorName}: ${content}
`;
                
                // Add attachments if any
                if (message.attachments.size > 0) {
                    message.attachments.forEach(attachment => {
                        // Check if it's an image (by file extension)
                        const isImage = attachment.url.match(/.(jpg|jpeg|png|gif|webp)$/i);
                        
                        if (isImage) {
                            // Embed image directly
                            transcript += `  🖼️ Image: ${attachment.url}
`;
                        } else {
                            // Regular file attachment
                            transcript += `  📎 File: ${attachment.url}
`;
                        }
                    });
                }
            }
            
            console.log(`Transcript collected successfully (${sortedMessages.length} messages from user's perspective)`);
            return transcript;
        } catch (error) {
            console.error('Error collecting ticket transcript:', error);
            return null;
        }
    }
    
    // Send detailed audit log to staff channel
    async sendAuditLog(pair, closedBy) {
        try {
            const auditChannel = await this.client.channels.fetch('1461471416753848320');
            if (!auditChannel) {
                console.log('Audit channel not found');
                return;
            }
            
            // Collect full conversation for audit
            const auditTranscript = await this.collectFullAuditTranscript(pair);
            
            // Create main audit log embed
            const auditEmbed = new Discord.EmbedBuilder()
                .setTitle(`🎫 Ticket Audit Log - ${pair.ticket_code}`)
                .addFields(
                    { name: '👤 User', value: `<@${pair.user_id}>`, inline: true },
                    { name: '🔐 Closed By', value: closedBy === 'user' ? 'User Self-Closure' : 'Support Team', inline: true },
                    { name: '📅 Created', value: new Date(pair.created_at).toLocaleString(), inline: true },
                    { name: '⏱️ Duration', value: this.calculateTicketDuration(pair.created_at), inline: true },
                    { name: '🔢 Message Count', value: auditTranscript.messageCount.toString(), inline: true },
                    { name: '📎 Attachments', value: auditTranscript.attachmentCount.toString(), inline: true }
                )
                .setColor(closedBy === 'user' ? '#00ff00' : '#ff0000')
                .setTimestamp();
            
            // Send main audit log
            await auditChannel.send({ embeds: [auditEmbed] });
            
            // Send conversation log if there's content
            if (auditTranscript.formattedLog.trim()) {
                // Split long transcripts into multiple messages
                const logChunks = this.splitLongText(auditTranscript.formattedLog, 1900);
                
                for (let i = 0; i < logChunks.length; i++) {
                    const chunkEmbed = new Discord.EmbedBuilder()
                        .setTitle(`📝 Conversation Log - Part ${i + 1}/${logChunks.length}`)
                        .setDescription(logChunks[i])
                        .setColor('#0099ff')
                        .setFooter({ text: `Ticket: ${pair.ticket_code}` });
                    
                    await auditChannel.send({ embeds: [chunkEmbed] });
                }
            }
            
            console.log(`Detailed audit log sent for ticket ${pair.ticket_code}`);
        } catch (error) {
            console.error('Error sending audit log:', error);
        }
    }
    
    // Calculate ticket duration
    calculateTicketDuration(createdAt) {
        const created = new Date(createdAt);
        const closed = new Date();
        const diffMs = closed - created;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        
        if (diffHours > 0) {
            return `${diffHours}h ${diffMinutes}m`;
        } else {
            return `${diffMinutes}m`;
        }
    }
    
    // Split long text into chunks
    splitLongText(text, maxLength) {
        const lines = text.split('\n');
        const chunks = [];
        let currentChunk = '';
        
        for (const line of lines) {
            if (currentChunk.length + line.length > maxLength) {
                chunks.push(currentChunk);
                currentChunk = line + '\n';
            } else {
                currentChunk += line + '\n';
            }
        }
        
        if (currentChunk) chunks.push(currentChunk);
        return chunks;
    }
    
    // Collect full audit transcript with all messages
    async collectFullAuditTranscript(pair) {
        try {
            const userChannel = await this.client.channels.fetch(pair.user_channel);
            const staffChannel = await this.client.channels.fetch(pair.staff_channel);
            
            if (!userChannel || !staffChannel) {
                return { formattedLog: 'Channels not accessible', messageCount: 0, attachmentCount: 0 };
            }
            
            // Fetch messages from both channels
            const userMessages = await userChannel.messages.fetch({ limit: 100 });
            const staffMessages = await staffChannel.messages.fetch({ limit: 100 });
            
            // Combine and sort all messages
            const allMessages = [...userMessages.values(), ...staffMessages.values()]
                .sort((a, b) => a.createdTimestamp - b.createdTimestamp);
            
            let formattedLog = `**Audit Log for Ticket ${pair.ticket_code}**\n\n`;
            let attachmentCount = 0;
            
            for (const message of allMessages) {
                const timestamp = new Date(message.createdTimestamp).toLocaleString();
                const channelType = message.channel.id === pair.user_channel ? '[USER]' : '[STAFF]';
                
                // Determine message author
                let authorDisplay = '';
                if (message.webhookId) {
                    authorDisplay = message.author.username; // User message via webhook
                } else if (message.author.bot && message.content?.startsWith('**Support:**')) {
                    authorDisplay = 'Support Team';
                } else if (message.author.bot) {
                    authorDisplay = 'System';
                } else {
                    authorDisplay = message.author.tag;
                }
                
                // Clean content
                let content = message.content || '(no content)';
                if (content.startsWith('**Support:**')) {
                    content = content.substring(11).trim();
                }
                
                formattedLog += `[${timestamp}] ${channelType} ${authorDisplay}: ${content}\n`;
                
                // Count and log attachments
                if (message.attachments.size > 0) {
                    attachmentCount += message.attachments.size;
                    message.attachments.forEach((attachment, index) => {
                        const fileType = attachment.url.match(/\.(jpg|jpeg|png|gif|webp|pdf|txt|docx)$/i) ? '📎' : '📁';
                        formattedLog += `  ${fileType} Attachment ${index + 1}: ${attachment.url}\n`;
                    });
                }
            }
            
            return {
                formattedLog: formattedLog,
                messageCount: allMessages.length,
                attachmentCount: attachmentCount
            };
        } catch (error) {
            console.error('Error collecting audit transcript:', error);
            return { formattedLog: `Error collecting audit log: ${error.message}`, messageCount: 0, attachmentCount: 0 };
        }
    }
    
    // Send ticket transcript to user via DM with embedded images
    async sendTicketTranscriptToUser(pair, transcript) {
        try {
            const user = await this.client.users.fetch(pair.user_id);
            if (!user) {
                console.log(`Could not find user ${pair.user_id} for transcript`);
                return;
            }
            
            // Parse transcript to extract images and create proper embeds
            const lines = transcript.split('\n');
            let mainDescription = '';
            const imageUrls = [];
            
            // Separate text content from image URLs
            for (const line of lines) {
                if (line.includes('🖼️ Image:')) {
                    // Extract image URL
                    const imageUrl = line.replace('🖼️ Image: ', '').trim();
                    if (imageUrl) {
                        imageUrls.push(imageUrl);
                    }
                } else {
                    mainDescription += line + '\n';
                }
            }
            
            // Truncate description if too long
            if (mainDescription.length > 3500) {
                mainDescription = mainDescription.substring(0, 3500) + '...\n\n*Transcript truncated due to length*';
            }
            
            // Create main embed
            const mainEmbed = new Discord.EmbedBuilder()
                .setTitle(`🎫 Ticket Transcript - ${pair.ticket_code}`)
                .setDescription(mainDescription)
                .setColor('#00ff00')
                .setTimestamp();
            
            // Send main transcript
            await user.send({ embeds: [mainEmbed] });
            
            // Send images separately (Discord limitation: max 10 embeds per message)
            if (imageUrls.length > 0) {
                console.log(`Sending ${imageUrls.length} images to user`);
                
                // Send images in batches of 10
                for (let i = 0; i < imageUrls.length; i += 10) {
                    const batch = imageUrls.slice(i, i + 10);
                    const imageEmbeds = batch.map(url => 
                        new Discord.EmbedBuilder()
                            .setImage(url)
                            .setColor('#00ff00')
                    );
                    
                    await user.send({ 
                        content: `🖼️ Images from your ticket (Batch ${Math.floor(i/10) + 1}):`,
                        embeds: imageEmbeds 
                    });
                }
            }
            
            console.log(`Transcript with ${imageUrls.length} images sent to user ${user.tag}`);
        } catch (error) {
            console.error('Error sending transcript to user:', error);
        }
    }
    
    // Close ticket channels
    async closeTicketChannels(channelId, closedBy = 'unknown') {
        console.log(`Attempting to close ticket channels for channelId: ${channelId}`);
        try {
            const pair = this.findTicketPairByChannelId(channelId);
            if (!pair) {
                console.log(`No ticket pair found for channelId: ${channelId}`);
                return;
            }
            
            // Send audit log first
            await this.sendAuditLog(pair, closedBy);
            
            // Collect transcript before closing channels
            console.log(`Collecting transcript before closing ticket ${pair.ticket_code}`);
            const transcript = await this.collectTicketTranscript(pair, closedBy);
            
            // Send transcript to user if collected successfully
            if (transcript) {
                await this.sendTicketTranscriptToUser(pair, transcript);
            }

            console.log(`Found ticket pair:`, pair);
            console.log(`User channel ID: ${pair.user_channel}`);
            console.log(`Staff channel ID: ${pair.staff_channel}`);

            // Try to delete both channels with error handling
            try {
                console.log(`Attempting to fetch and delete user channel: ${pair.user_channel}`);
                const userChannel = await this.client.channels.fetch(pair.user_channel);
                if (userChannel) {
                    console.log(`Deleting user channel: ${userChannel.name} (${userChannel.id})`);
                    console.log(`Bot permissions in user channel: ${userChannel.permissionsFor(this.client.user)?.has(Discord.PermissionFlagsBits.ManageChannels) ? 'HAS MANAGE_CHANNELS' : 'MISSING MANAGE_CHANNELS'}`);
                    await userChannel.delete();
                    console.log(`User channel deleted successfully`);
                } else {
                    console.log(`User channel not found`);
                }
            } catch (error) {
                console.log(`Could not delete user channel ${pair.user_channel}:`, error.message);
                console.log(`Error code: ${error.code}`);
            }
            
            try {
                console.log(`Attempting to fetch and delete staff channel: ${pair.staff_channel}`);
                const staffChannel = await this.client.channels.fetch(pair.staff_channel);
                if (staffChannel) {
                    console.log(`Deleting staff channel: ${staffChannel.name} (${staffChannel.id})`);
                    console.log(`Bot permissions in staff channel: ${staffChannel.permissionsFor(this.client.user)?.has(Discord.PermissionFlagsBits.ManageChannels) ? 'HAS MANAGE_CHANNELS' : 'MISSING MANAGE_CHANNELS'}`);
                    await staffChannel.delete();
                    console.log(`Staff channel deleted successfully`);
                } else {
                    console.log(`Staff channel not found`);
                }
            } catch (error) {
                console.log(`Could not delete staff channel ${pair.staff_channel}:`, error.message);
                console.log(`Error code: ${error.code}`);
            }

            // Clean up data
            console.log(`Cleaning up ticket pair data`);
            delete this.channelData.ticket_pairs[pair.user_channel];
            delete this.channelData.ticket_pairs[pair.staff_channel];

            // Clean up message tracking
            console.log(`Cleaning up message tracking`);
            let cleanedTracking = 0;
            Object.keys(this.channelData.message_tracking).forEach(msgId => {
                const tracking = this.channelData.message_tracking[msgId];
                if (tracking && (
                    tracking.original_channel === pair.user_channel || 
                    tracking.target_channel === pair.user_channel ||
                    tracking.original_channel === pair.staff_channel ||
                    tracking.target_channel === pair.staff_channel)) {
                    delete this.channelData.message_tracking[msgId];
                    cleanedTracking++;
                }
            });
            console.log(`Cleaned up ${cleanedTracking} message tracking entries`);

            this.saveChannels();
            console.log(`✅ Ticket channels closed successfully for ticket ${pair.ticket_code}`);
        } catch (error) {
            console.error('❌ Error closing ticket channels:', error);
            throw error; // Re-throw to let caller handle it
        }
    }
}

module.exports = TicketRelaySystem;