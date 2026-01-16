const Discord = require("discord.js")
const TicketRelaySystem = require("./handler/TicketRelaySystem")

const config = require("./config.js");

const client = new Discord.Client({ 
  intents: [ 
    Discord.GatewayIntentBits.Guilds,
    Discord.GatewayIntentBits.GuildMessages,
    Discord.GatewayIntentBits.MessageContent,
    Discord.GatewayIntentBits.GuildMembers,
    '32767'
       ]
    });

// Initialize relay system
let relaySystem;

module.exports = client

client.on('interactionCreate', (interaction) => {

  if(interaction.type === Discord.InteractionType.ApplicationCommand){

      const cmd = client.slashCommands.get(interaction.commandName);

      if (!cmd) return interaction.reply(`Error`);

      interaction["member"] = interaction.guild.members.cache.get(interaction.user.id);

      cmd.run(client, interaction)

   }
})

// Handle ticket messages: user messages go to staff, staff use .say command
client.on('messageCreate', async (message) => {
  console.log(`DEBUG: Message received from ${message.author.tag} in channel ${message.channel.id}`);
  console.log(`DEBUG: Message content: "${message.content}"`);
  console.log(`DEBUG: Is bot: ${message.author.bot}, Is guild: ${!!message.guild}`);
  
  // Ignore bot messages and DMs
  if (message.author.bot || !message.guild) {
    console.log(`DEBUG: Ignoring bot/DM message`);
    return;
  }

  console.log(`DEBUG: Checking if ${message.channel.id} is ticket channel...`);
  console.log(`DEBUG: Relay system available: ${!!relaySystem}`);
  
  // Check if this is a ticket channel
  if (!relaySystem || !relaySystem.isTicketChannel(message.channel.id)) {
    console.log(`DEBUG: Channel ${message.channel.id} is not a ticket channel`);
    return;
  }

  const channelPair = relaySystem.channelData.ticket_pairs[message.channel.id];
  if (!channelPair) {
    console.log(`DEBUG: No channel pair found for ${message.channel.id}`);
    return;
  }
  
  console.log(`DEBUG: Found channel pair - User: ${channelPair.user_channel}, Staff: ${channelPair.staff_channel}`);

  const config = require('./json/config.ticket.json');
  
  // Handle user messages (forward to staff channel)
  if (message.channel.id === channelPair.user_channel) {
    // Forward user messages to staff channel
    await relaySystem.forwardMessage(message, channelPair.staff_channel, 'user');
    return;
  }
  
  // Handle staff .say commands (send to user channel)
  if (message.channel.id === channelPair.staff_channel && message.content.startsWith('.say ')) {
    console.log(`DEBUG: .say command detected from ${message.author.tag}`);
    console.log(`DEBUG: Message content: "${message.content}"`);
    console.log(`DEBUG: Attachments: ${message.attachments.size}`);
    
    // Check if user has staff role
    const staffRole = message.guild.roles.cache.get(config.config_principais.cargo_staff);
    const member = message.guild.members.cache.get(message.author.id);
    
    console.log(`DEBUG: Staff role check - Role exists: ${!!staffRole}, Member has role: ${member?.roles.cache.has(staffRole?.id)}`);
    
    if (staffRole && member && member.roles.cache.has(staffRole.id)) {
      console.log(`DEBUG: User has permission, processing .say command`);
      const sayContent = message.content.slice(5).trim();
      
      if (sayContent || message.attachments.size > 0) {
        try {
          const userChannel = await client.channels.fetch(channelPair.user_channel);
          if (userChannel) {
            // Prepare message content
            let messageContent = '';
            if (sayContent) {
              messageContent = `**Support:** ${sayContent}`;
            }
            
            // Handle attachments
            let files = [];
            if (message.attachments.size > 0) {
              message.attachments.forEach(attachment => {
                files.push(attachment.url);
              });
            }
            
            console.log(`DEBUG: Sending to user channel ${userChannel.id}`);
            console.log(`DEBUG: Content: "${messageContent}"`);
            console.log(`DEBUG: Files: ${files.length}`);
            
            // Send message with both text and attachments
            await userChannel.send({
              content: messageContent || undefined,
              files: files.length > 0 ? files : undefined
            });
            
            console.log(`DEBUG: Message sent successfully`);
            message.react('✅');
          }
        } catch (error) {
          console.error('Error sending .say message:', error);
          message.reply({
            content: `❌ Failed to send message: ${error.message}`,
            flags: [Discord.MessageFlags.Ephemeral]
          });
        }
      } else {
        message.reply({
          content: "❌ Please provide a message to send. Usage: `.say your message here`",
          flags: [Discord.MessageFlags.Ephemeral]
        });
      }
      return; // Stop processing
    }
  }
  
  // Block regular staff messages (they must use .say command)
  if (message.channel.id === channelPair.staff_channel && !message.content.startsWith('.say ')) {
    // Silently ignore staff messages that aren't .say commands
    // This prevents accidental message spam
    return;
  }
})

client.once('ready', () => {
  console.log(`🔥 Estou online em ${client.user.username}!`)
  // Initialize relay system after client is ready
  relaySystem = new TicketRelaySystem(client);
  client.relaySystem = relaySystem; // Attach to client for access in events
  console.log('✅ Relay system initialized');
})


client.slashCommands = new Discord.Collection()

require('./handler')(client)

client.login(config.token)

// Consolidated interaction handler
client.on("interactionCreate", async (interaction) => {
  try {
    // Handle slash commands
    if (interaction.type === Discord.InteractionType.ApplicationCommand) {
      const cmd = client.slashCommands.get(interaction.commandName);
      if (cmd) {
        interaction["member"] = interaction.guild.members.cache.get(interaction.user.id);
        await cmd.run(client, interaction);
      }
      return;
    }
    
    // Handle button/select menu interactions
    if (interaction.isButton() || interaction.isStringSelectMenu() || interaction.isModalSubmit()) {
      // Try each event handler
      try {
        await require('./events/ticket').execute(interaction, null, client);
      } catch (error) {
        console.log('Ticket handler error (continuing):', error.message);
      }
      
      try {
        await require('./events/config-ticket').execute(interaction, null, client);
      } catch (error) {
        console.log('Config-ticket handler error (continuing):', error.message);
      }
      
      try {
        await require('./events/gerenciar').execute(interaction, null, client);
      } catch (error) {
        console.log('Gerenciar handler error (continuing):', error.message);
      }
    }
  } catch (error) {
    console.error('Global interaction error:', error);
    if (interaction.replied || interaction.deferred) {
      try {
        await interaction.followUp({ content: 'An error occurred while processing your request.', ephemeral: true });
      } catch (followUpError) {
        console.log('Failed to send follow-up error message');
      }
    } else {
      try {
        await interaction.reply({ content: 'An error occurred while processing your request.', ephemeral: true });
      } catch (replyError) {
        console.log('Failed to send error message');
      }
    }
  }
});