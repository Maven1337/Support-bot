const Discord = require("discord.js");
const config1 = require("../config.js");
const ticket = require("../json/config.ticket.json");
const { QuickDB } = require("quick.db");
const db = new QuickDB({ table: "ticket" });
const randomString = require("randomized-string");
const fs = require('fs');
const assumedFilePath = "json/assumidos.json";
function readAssumedData() {
  try {
    const data = fs.readFileSync(assumedFilePath, "utf8");
    return JSON.parse(data);
  } catch (err) {
    return {};
  }
}
function saveAssumedData(data) {
  fs.writeFileSync(assumedFilePath, JSON.stringify(data, null, 4), "utf8");
}


module.exports = {
    name: 'ticket',
    async execute(interaction, message, client) {
        const rawData = fs.readFileSync('json/config.ticket.json');
        const config = JSON.parse(rawData);

        // Handle claim ticket button
        if(interaction.customId === "claim_ticket") {
            // Check if user has staff role
            const user1 = interaction.guild.members.cache.get(interaction.user.id);
            const roleIdToCheck = ticket.config_principais.cargo_staff;
            const hasRequiredRole = user1.roles.cache.has(roleIdToCheck);
            
            if (!hasRequiredRole) {
                await interaction.reply({ 
                    content: "You do not have permission to claim this ticket.", 
                    flags: [Discord.MessageFlags.Ephemeral] 
                });
                return;
            }
            
            // Update ticket to show claimed by this staff member
            const channelId = interaction.channel.id;
            const pair = interaction.client.relaySystem.channelData.ticket_pairs[channelId];
            
            if (pair) {
                // Update the ticket database to show this staff member claimed it
                await db.set(`ticket_${pair.user_channel}`, {
                    usuario: pair.user_id,
                    motivo: "Ticket claimed",
                    codigo: pair.ticket_code,
                    staff: interaction.user.id
                });
                
                await interaction.reply({
                    content: `✅ Ticket claimed by ${interaction.user}`,
                    flags: [Discord.MessageFlags.Ephemeral]
                });
                
                // Update button to show it's claimed
                await interaction.message.edit({
                    components: [
                        new Discord.ActionRowBuilder()
                            .addComponents(
                                new Discord.ButtonBuilder()
                                    .setCustomId('claim_ticket')
                                    .setLabel('Claimed by ' + interaction.user.displayName)
                                    .setStyle(Discord.ButtonStyle.Success)
                                    .setDisabled(true),
                                new Discord.ButtonBuilder()
                                    .setCustomId('close_ticket')
                                    .setLabel('Close Ticket')
                                    .setStyle(Discord.ButtonStyle.Danger)
                            )
                    ]
                });
            }
            return;
        }
        
        // Handle user close ticket button
        if(interaction.customId === "user_close_ticket") {
            console.log(`DEBUG: User close ticket button detected from ${interaction.user.tag}`);
            console.log(`DEBUG: Channel ID: ${interaction.channel.id}`);
            
            try {
                console.log(`=== USER CLOSE TICKET DEBUG ===`);
                console.log(`User: ${interaction.user.tag} (${interaction.user.id})`);
                console.log(`Channel: ${interaction.channel.name} (${interaction.channel.id})`);
                console.log(`Guild: ${interaction.guild.name} (${interaction.guild.id})`);
                
                // Acknowledge the close request and show countdown
                await interaction.reply({
                    content: `🎫 Ticket closing in 10 seconds... A log of this conversation will be sent to your DMs.`,
                    flags: [Discord.MessageFlags.Ephemeral]
                });
                
                // Wait 10 seconds before closing
                setTimeout(async () => {
                    try {
                        // Close the ticket using relay system
                        const channelId = interaction.channel.id;
                        console.log(`Calling closeTicketChannels(${channelId})`);
                        await interaction.client.relaySystem.closeTicketChannels(channelId, 'user');
                        console.log(`closeTicketChannels completed`);
                        
                        // Try to send final confirmation, but handle if channel is already deleted
                        try {
                            const channel = await interaction.client.channels.fetch(interaction.channel.id);
                            if (channel) {
                                await channel.send(`✅ Ticket closed successfully. Check your DMs for the conversation log.`);
                            }
                        } catch (replyError) {
                            // Channel might be deleted, ignore reply error
                            console.log('Ticket closed successfully, channel already deleted');
                        }
                    } catch (error) {
                        console.error('Error closing ticket:', error);
                    }
                }, 10000); // 10 seconds delay
                
            } catch (error) {
                console.error('Error handling user close ticket:', error);
                try {
                    await interaction.reply({
                        content: `❌ Error processing close request: ${error.message}`,
                        flags: [Discord.MessageFlags.Ephemeral]
                    });
                } catch (replyError) {
                    // Ignore reply errors
                }
            }
            return;
        }
        
        // Handle staff close ticket button
        if(interaction.customId === "close_ticket") {
            console.log(`DEBUG: Staff close ticket button detected from ${interaction.user.tag}`);
            console.log(`DEBUG: Channel ID: ${interaction.channel.id}`);
            // Check if user has staff role
            const user1 = interaction.guild.members.cache.get(interaction.user.id);
            const roleIdToCheck = ticket.config_principais.cargo_staff;
            const hasRequiredRole = user1.roles.cache.has(roleIdToCheck);
            
            if (!hasRequiredRole) {
                await interaction.reply({ 
                    content: "You do not have permission to close this ticket.", 
                    flags: [Discord.MessageFlags.Ephemeral] 
                });
                return;
            }
            
            try {
                console.log(`=== CLOSE TICKET DEBUG ===`);
                console.log(`User: ${interaction.user.tag} (${interaction.user.id})`);
                console.log(`Channel: ${interaction.channel.name} (${interaction.channel.id})`);
                console.log(`Guild: ${interaction.guild.name} (${interaction.guild.id})`);
                
                // Close the ticket using relay system
                const channelId = interaction.channel.id;
                console.log(`Calling closeTicketChannels(${channelId})`);
                await interaction.client.relaySystem.closeTicketChannels(channelId, 'support');
                console.log(`closeTicketChannels completed`);
                
                // Try to reply, but handle if channel is already deleted
                try {
                    await interaction.reply({
                        content: `✅ Ticket closed by ${interaction.user}`
                    });
                } catch (replyError) {
                    // Channel might be deleted, ignore reply error
                    console.log('Ticket closed successfully, channel already deleted');
                }
            } catch (error) {
                console.error('Error closing ticket:', error);
                try {
                    await interaction.reply({
                        content: `❌ Error closing ticket: ${error.message}`,
                        flags: [Discord.MessageFlags.Ephemeral]
                    });
                } catch (replyError) {
                    // Ignore reply errors
                }
            }
            return;
        }

        if(interaction.customId === "abrir-ticket") {
            const cleanUsername = interaction.user.username
      .toLowerCase()
      .replace(/[\s._]/g, "");
  
    const channel = interaction.guild.channels.cache.find(
      (c) => c.name === `🎫-${cleanUsername}`
    );
  
    if (channel)
      return interaction.reply({
        embeds: [
          new Discord.EmbedBuilder()
          .setColor("#ce717b")
            .setDescription(
              `${interaction.user} You already have an open ticket in ${channel}.`
            ),
        ],
        components: [
          new Discord.ActionRowBuilder()
            .addComponents(
              new Discord.ButtonBuilder()
                .setLabel("Ir para o seu Ticket")
                .setStyle(Discord.ButtonStyle.Link)
                .setURL(channel.url)
            ),
        ],
        flags: [Discord.MessageFlags.Ephemeral],
      });

            const modal = new Discord.ModalBuilder().setCustomId("modal_ticket").setTitle("Describe the reason for the ticket")

            const text = new Discord.TextInputBuilder()
            .setCustomId("motivo")
            .setLabel("Describe the reason for the ticket")
            .setPlaceholder("Type here ✏")
            .setStyle(1)

            modal.addComponents(new Discord.ActionRowBuilder().addComponents(text))
            
            return interaction.showModal(modal)
        }

        if(interaction.isModalSubmit() && interaction.customId === "modal_ticket"){
            const motivo = interaction.fields.getTextInputValue("motivo");
            
            await interaction.reply({
                content:`Your Ticket is being opened, please wait...`,
                flags: [Discord.MessageFlags.Ephemeral]
            });

            try {
                console.log(`Creating ticket for user: ${interaction.user.tag} (${interaction.user.id})`);
                console.log(`Ticket reason: ${motivo}`);
                
                await db.add(`quantiaticket_${interaction.user.id}`, 1);
                const abc = await db.get(`quantiaticket_${interaction.user.id}`);
                const ticketCode = randomString.generate({ length: 6, charset: "hex" }).toUpperCase();
                
                console.log(`Generated ticket code: ${ticketCode}`);
                console.log(`Relay system available: ${!!interaction.client.relaySystem}`);
                
                const { userChannel, staffChannel } = await interaction.client.relaySystem.createTicketChannels(interaction.guild, interaction.user, ticketCode);
                
                console.log(`Created channels - User: ${userChannel.id}, Staff: ${staffChannel.id}`);

                await interaction.editReply({
                    content:`${interaction.user} Your ticket was opened no canal: ${userChannel.url}`,
                    components:[
                        new Discord.ActionRowBuilder()
                        .addComponents(
                            new Discord.ButtonBuilder()
                            .setStyle(5)
                            .setURL(userChannel.url)
                            .setLabel("Ir para o ticket")
                        )
                    ]
                });

                await db.set(`ticket_${userChannel.id}`, {
                    usuario: interaction.user.id,
                    motivo: motivo,
                    codigo: ticketCode,
                    staff: "No one handled"
                });
                
                // Send ticket reason as user message to staff channel using webhook
                try {
                    const user = await interaction.client.users.fetch(interaction.user.id);
                    const webhook = await interaction.client.relaySystem.getOrCreateWebhook(staffChannel, user);
                    
                    if (webhook) {
                        await webhook.send({
                            content: `**Ticket Reason:** ${motivo}`,
                            username: user.username,
                            avatarURL: user.displayAvatarURL({ dynamic: true, size: 256 })
                        });
                        console.log(`Sent ticket reason to staff channel via webhook for user ${user.tag}`);
                    }
                } catch (error) {
                    console.error('Error sending ticket reason:', error);
                }
                
                console.log(`Ticket creation completed successfully for ${interaction.user.tag}`);
            } catch (error) {
                console.error('Error creating ticket:', error);
                await interaction.editReply({
                    content: `❌ Sorry, there was an error creating your ticket. Please try again or contact an administrator. Error: ${error.message}`,
                    components: []
                });
            }
        }

        if(interaction.customId === "painel_staff"){
          const user1 = interaction.guild.members.cache.get(interaction.user.id);
          const roleIdToCheck = ticket.config_principais.cargo_staff;
        
          const hasRequiredRole = user1.roles.cache.has(roleIdToCheck);
        
          if (!hasRequiredRole) {
            await interaction.reply({ content: "You do not have permission to use this button.", flags: [Discord.MessageFlags.Ephemeral] });
            return;
          }
            interaction.reply({
                content:`${interaction.user}`,
                embeds:[
                    new Discord.EmbedBuilder()
                    .setDescription("✅ | Staff Panel opened successfully!")
                ], 
                flags: [Discord.MessageFlags.Ephemeral],
                components:[
                    new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.StringSelectMenuBuilder()
                        .setCustomId("painelstaff")
                        .setPlaceholder("Choose an option")
                        .addOptions(
                            {
                                label:"Call User",
                                description:"Notifique o usuario",
                                value:"Cham_User",
                            },
                            {
                                label:"Add a user",
                                description:"Adicione um usuario!",
                                value:"add_user",
                            },
                            {
                                label:"Remove a user",
                                description:"Remove a user do ticket!",
                                value:"remove_user",
                            },
                        )
                    )
                ]
            })
        }

        if(interaction.isStringSelectMenu() && interaction.customId === "painelstaff"){
            const options = interaction.values[0]
            const tickets = await db.get(`ticket_${interaction.channel.id}`) 
            const usuario = tickets.usuario
            const user = interaction.guild.members.cache.get(usuario)
            const motivo = tickets.motivo
            const codigo = tickets.codigo
            const staff = interaction.guild.members.cache.get(tickets.staff)

            if(options === "Cham_User"){
                user.send({
                    content:`The Staff ${interaction.user}, is calling you, see the reason in the ticket: ${interaction.channel.url}`,
                    components:[
                        new Discord.ActionRowBuilder()
                        .addComponents(
                            new Discord.ButtonBuilder()
                            .setLabel("Ir para o ticket")
                            .setStyle(5)
                            .setURL(interaction.channel.url)
                        )
                    ]
                })

                interaction.reply({
                    content:`User has been notified`,
                    flags: [Discord.MessageFlags.Ephemeral]
                })
            }



            if(options === "add_user"){



                interaction.update({
                    embeds: [
                      new Discord.EmbedBuilder().setDescription(
                        `👤 | Mention or send the ID of the user you want to add!`
                      ),
                    ],
                    components: [],
                    flags: [Discord.MessageFlags.Ephemeral],
                  });
          
                  const filter = (i) => i.member.id === interaction.user.id;
                  const collector = interaction.channel.createMessageCollector({
                    filter,
                  });
          
                  collector.on("collect", async (collect) => {
                    const user_content = await collect.content;
                    collect.delete();
          
                    const user_collected =
                      interaction.guild.members.cache.get(user_content);
          
                    if (!user_collected)
                      return interaction.editReply({
                        embeds: [
                          new Discord.EmbedBuilder().setDescription(
                            `Could not find user \`${user_content}\`, please try again!`
                          ),
                        ],
                        components: [],
                        flags: [Discord.MessageFlags.Ephemeral],
                      });
          
                    if (
                      interaction.channel
                        .permissionsFor(user_collected.id)
                        .has(Discord.PermissionFlagsBits.ViewChannel)
                    )
                      return interaction.editReply({
                        embeds: [
                          new Discord.EmbedBuilder().setDescription(
                            `The user ${user_collected}(\`${user_collected.id}\`) already has access to the ticket!`
                          ),
                        ],
                        components: [],
                        flags: [Discord.MessageFlags.Ephemeral],
                      });
          
          
          
                            const permissionOverwrites = [
                                {
                          id: interaction.guild.id,
                          deny: [Discord.PermissionFlagsBits.ViewChannel],
                        },
                        {
                          id: user.id,
                          allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.SendMessages,
                            Discord.PermissionFlagsBits.AttachFiles,
                            Discord.PermissionFlagsBits.AddReactions,
                            Discord.PermissionFlagsBits.ReadMessageHistory,
                          ],
                        },
                        {
                          id: user_collected.id,
                          allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.SendMessages,
                            Discord.PermissionFlagsBits.AttachFiles,
                            Discord.PermissionFlagsBits.AddReactions,
                            Discord.PermissionFlagsBits.ReadMessageHistory,
                          ],
                        },
                        {
                          id: ticket.config_principais.cargo_staff,
                          allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.SendMessages,
                            Discord.PermissionFlagsBits.AttachFiles,
                            Discord.PermissionFlagsBits.AddReactions,
                            Discord.PermissionFlagsBits.ReadMessageHistory,
                          ],
                        },
                ];

                      
                      
                    await interaction.channel.edit({
                      permissionOverwrites: permissionOverwrites,
                    });
          
                    interaction.editReply({
                      embeds: [
                        new Discord.EmbedBuilder().setDescription(
                          `The user ${user_collected}(\`${user_collected.id}\`) has been added successfully!`
                        ),
                      ],
                      components: [],
                      flags: [Discord.MessageFlags.Ephemeral],
                    });
          
                    collector.stop();
                  });
          


            }



            if(options === "remove_user"){


                interaction.update({
                    embeds: [
                      new Discord.EmbedBuilder().setDescription(
                        `👤 | Mention or send the ID of the user you want to remove!`
                      ),
                    ],
                    components: [],
                    flags: [Discord.MessageFlags.Ephemeral],
                  });
          
                  const filter = (i) => i.member.id === interaction.user.id;
                  const collector = interaction.channel.createMessageCollector({
                    filter,
                  });
          
                  collector.on("collect", async (collect) => {
                    const user_content = await collect.content;
                    collect.delete();
          
                    const user_collected =
                      interaction.guild.members.cache.get(user_content);
          
                    if (!user_collected)
                      return interaction.editReply({
                        embeds: [
                          new Discord.EmbedBuilder().setDescription(
                            `Could not find user \`${user_content}\`, please try again!`
                          ),
                        ],
                        components: [],
                        flags: [Discord.MessageFlags.Ephemeral],
                      });
          
                    if (
                      !interaction.channel
                        .permissionsFor(user_collected.id)
                        .has(Discord.PermissionFlagsBits.ViewChannel)
                    )
                      return interaction.editReply({
                        embeds: [
                          new Discord.EmbedBuilder().setDescription(
                            `The user ${user_collected}(\`${user_collected.id}\`) does not have access to the ticket!`
                          ),
                        ],
                        components: [],
                        flags: [Discord.MessageFlags.Ephemeral],
                      });
                      const cargoIDs = ticket.config_principais.cargo_staff;
                      const permissionOverwrites = [
                        {
                          id: interaction.guild.id,
                          deny: [Discord.PermissionFlagsBits.ViewChannel],
                        },
                        {
                          id: user_collected.id,
                          deny: [Discord.PermissionFlagsBits.ViewChannel],
                        },
                        {
                          id: user.id,
                          allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.SendMessages,
                            Discord.PermissionFlagsBits.AttachFiles,
                            Discord.PermissionFlagsBits.AddReactions,
                            Discord.PermissionFlagsBits.ReadMessageHistory,
                          ],
                        },
                        {
                          id: cargoIDs,
                          allow: [
                            Discord.PermissionFlagsBits.ViewChannel,
                            Discord.PermissionFlagsBits.SendMessages,
                            Discord.PermissionFlagsBits.AttachFiles,
                            Discord.PermissionFlagsBits.AddReactions,
                            Discord.PermissionFlagsBits.ReadMessageHistory,
                          ],
                        },
                ];
                    
                   
                  
                    await interaction.channel.edit({
                      permissionOverwrites: permissionOverwrites,
                    });
          
                    interaction.editReply({
                      embeds: [
                        new Discord.EmbedBuilder().setDescription(
                          `The user ${user_collected}(\`${user_collected.id}\`) has been removed successfully!`
                        ),
                      ],
                      components: [],
                      flags: [Discord.MessageFlags.Ephemeral],
                    });
          
                    collector.stop();

                  })

                }
          


            
        }


        if(interaction.customId === "finalization_ticket"){
            const tickets = await db.get(`ticket_${interaction.channel.id}`)
            const usuario = tickets.usuario
            const user = interaction.guild.members.cache.get(usuario)
            const motivo = tickets.motivo
            const codigo = tickets.codigo
            const logs = interaction.guild.channels.cache.get(ticket.config_principais.channel_logs)
            const assumiu = interaction.guild.members.cache.get(tickets.staff)
            const assumiu1 = tickets.staff

            const user1 = interaction.guild.members.cache.get(interaction.user.id);
            const roleIdToCheck = ticket.config_principais.cargo_staff;
          
            const hasRequiredRole = user1.roles.cache.has(roleIdToCheck);;
          
            if (!hasRequiredRole) {
              await interaction.reply({ content: "You do not have permission to use this button.", flags: [Discord.MessageFlags.Ephemeral] });
              return;
            }
            interaction.reply({
                content:`This ticket will be finalized in a few seconds...`
            })

            setTimeout(() => {
                interaction.channel.delete()
            }, 5000)
            if(!logs) return console.log("Logs Channel not configured");

            logs.send({
                content:"Ticket Finished",
                embeds:[
                    new Discord.EmbedBuilder()
                    .addFields(
                        {
                            name:`Ticket Owner`,
                            value:`${user}`,
                            inline:true
                        },
                        {
                            name:`Who Closed`,
                            value:`${interaction.user}`,
                            inline:true
                        },
                        {
                            name:`Who Handled?`,
                            value:`${assumiu ?? `No one handled`}`,
                            inline:true
                        },
                        {
                            name:`Ticket Reason`,
                            value:`\`${motivo}\``,
                            inline:true
                        },
                        {
                            name:`Ticket Code`,
                            value:`\`${codigo}\``,
                            inline:true
                        }
                    )
                ]
            })
            const lags = require('../json/logs.json'); 
            

            const idDoUsuario = user.id;
            const newUserLog = {
              dono_ticket: idDoUsuario,
              fechou_ticket: interaction.user.id,
              assumido: assumiu1 ?? 'No one handled',
              motivo: motivo,
              codigo: codigo,
            };
            
            
            if (!lags[idDoUsuario]) {
                
                lags[idDoUsuario] = [newUserLog];
              } else {
                
                lags[idDoUsuario].push(newUserLog);
              }
            
            
            fs.writeFileSync('json/logs.json', JSON.stringify(lags, null, 2), 'utf-8');

            user.send({
                content:"Ticket Finished",
                embeds:[
                    new Discord.EmbedBuilder()
                    .addFields(
                        {
                            name:`Ticket Owner`,
                            value:`${user}`,
                            inline:true
                        },
                        {
                            name:`Who Closed`,
                            value:`${interaction.user}`,
                            inline:true
                        },
                        {
                            name:`Who Handled?`,
                            value:`${assumiu ?? `No one handled`}`,
                            inline:true
                        },
                        {
                            name:`Ticket Reason`,
                            value:`\`${motivo}\``,
                            inline:true
                        },
                        {
                            name:`Ticket Code`,
                            value:`\`${codigo}\``,
                            inline:true
                        }
                    )
                ],
                components:[
                    new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.ButtonBuilder()
                        .setCustomId("avaliar_servidor")
                        .setLabel("Rate the service!")
                        .setEmoji("❤")
                        .setStyle(3)
                    )
                ]
            })
            db.set(`final_ticket_${user.id}`,{
                dono_ticket: idDoUsuario,
                fechou_ticket: interaction.user.id,
                assumido: assumiu1 ?? 'No one handled',
                motivo: motivo,
                codigo: codigo,
              }
              )

        }


        if (interaction.customId === "avaliar_servidor") {
            const modal = new Discord.ModalBuilder().setCustomId("modal_avalia").setTitle("Rate our service")

            const text = new Discord.TextInputBuilder()
            .setCustomId("numero_avalia")
            .setLabel("Choose from 1 to 5")
            .setPlaceholder("Type here ✏")
            .setStyle(1)
            .setMaxLength(1)
            .setValue("1")
            const desc = new Discord.TextInputBuilder()
            .setCustomId("desc_avalia")
            .setLabel("Tell us more about our service")
            .setPlaceholder("Type here ✏")
            .setStyle(1)
            .setValue("Gostei muito do atendimendo, rapido e pratico")

            modal.addComponents(new Discord.ActionRowBuilder().addComponents(text))
            modal.addComponents(new Discord.ActionRowBuilder().addComponents(desc))
            
            return interaction.showModal(modal)
        }

            if(interaction.isModalSubmit() && interaction.customId==="modal_avalia"){
                const num = interaction.fields.getTextInputValue("numero_avalia");
                const desc = interaction.fields.getTextInputValue("desc_avalia");
                const channel_avalia = interaction.client.channels.cache.get(ticket.config_principais.channel_avaliation);
                const tickets = await db.get(`final_ticket_${interaction.user.id}`)

                switch (num) {
                    case "1":{
                        interaction.update({content:"Sent successfully!", components:[], embeds:[]})
                        channel_avalia.send({
                            content:"Nova avaliação",
                            embeds:[
                                new Discord.EmbedBuilder()
                                .addFields({name:`Usuario`, value:`${interaction.user}`,inline:true})
                                .addFields({name:`Descrição`, value:`${desc}`,inline:true})
                                .addFields({name:`Avaliação:`, value:`⭐`,inline:true})
                                .addFields({name:`Who Handled:`, value:`${interaction.client.users.cache.get(tickets.assumido) ?? "\`No one handled\`"}`,inline:true})
                                .addFields({name:`Ticket Code:`, value:`\`${tickets.codigo}\``,inline:true})
                                .addFields({name:`Reason:`, value:`\`${tickets.motivo}\``,inline:true})
                            ]
                        })
                        db.delete(`final_ticket_${interaction.user.id}`)

                    }
                        
                        break;
                        case "2":{
                            interaction.update({content:"Sent successfully!", components:[], embeds:[]})
                            channel_avalia.send({
                                content:"Nova avaliação",
                                embeds:[
                                    new Discord.EmbedBuilder()
                                    .addFields({name:`Usuario`, value:`${interaction.user}`,inline:true})
                                    .addFields({name:`Descrição`, value:`${desc}`,inline:true})
                                    .addFields({name:`Avaliação:`, value:`⭐⭐`,inline:true})
                                    .addFields({name:`Who Handled:`, value:`${interaction.client.users.cache.get(tickets.assumido) ?? "\`No one handled\`"}`,inline:true})
                                    .addFields({name:`Ticket Code:`, value:`\`${tickets.codigo}\``,inline:true})
                                    .addFields({name:`Reason:`, value:`\`${tickets.motivo}\``,inline:true})
                                ]
                            })
                            db.delete(`final_ticket_${interaction.user.id}`)
    
                        }
                            
                            break;
                            case "3":{
                                interaction.update({content:"Sent successfully!", components:[], embeds:[]})
                                channel_avalia.send({
                                    content:"Nova avaliação",
                                    embeds:[
                                        new Discord.EmbedBuilder()
                                        .addFields({name:`Usuario`, value:`${interaction.user}`,inline:true})
                                        .addFields({name:`Descrição`, value:`${desc}`,inline:true})
                                        .addFields({name:`Avaliação:`, value:`⭐⭐⭐`,inline:true})
                                        .addFields({name:`Who Handled:`, value:`${interaction.client.users.cache.get(tickets.assumido) ?? "\`No one handled\`"}`,inline:true})
                                        .addFields({name:`Ticket Code:`, value:`\`${tickets.codigo}\``,inline:true})
                                        .addFields({name:`Reason:`, value:`\`${tickets.motivo}\``,inline:true})
                                    ]
                                })
                                db.delete(`final_ticket_${interaction.user.id}`)
        
                            }
                                
                                break;
                                case "4":{
                                    interaction.update({content:"Sent successfully!", components:[], embeds:[]})
                                    channel_avalia.send({
                                        content:"Nova avaliação",
                                        embeds:[
                                            new Discord.EmbedBuilder()
                                            .addFields({name:`Usuario`, value:`${interaction.user}`,inline:true})
                                            .addFields({name:`Descrição`, value:`${desc}`,inline:true})
                                            .addFields({name:`Avaliação:`, value:`⭐⭐⭐⭐`,inline:true})
                                            .addFields({name:`Who Handled:`, value:`${interaction.client.users.cache.get(tickets.assumido) ?? "\`No one handled\`"}`,inline:true})
                                            .addFields({name:`Ticket Code:`, value:`\`${tickets.codigo}\``,inline:true})
                                            .addFields({name:`Reason:`, value:`\`${tickets.motivo}\``,inline:true})
                                        ]
                                    })
                                    db.delete(`final_ticket_${interaction.user.id}`)
            
                                }
                                    
                                    break;
                                    case "5":{
                                        interaction.update({content:"Sent successfully!", components:[], embeds:[]})
                                        channel_avalia.send({
                                            content:"Nova avaliação",
                                            embeds:[
                                                new Discord.EmbedBuilder()
                                                .addFields({name:`Usuario`, value:`${interaction.user}`,inline:true})
                                                .addFields({name:`Descrição`, value:`${desc}`,inline:true})
                                                .addFields({name:`Avaliação:`, value:`⭐⭐⭐⭐⭐`,inline:true})
                                                .addFields({name:`Who Handled:`, value:`${interaction.client.users.cache.get(tickets.assumido) ?? "\`No one handled\`"}`,inline:true})
                                                .addFields({name:`Ticket Code:`, value:`\`${tickets.codigo}\``,inline:true})
                                                .addFields({name:`Reason:`, value:`\`${tickets.motivo}\``,inline:true})
                                            ]
                                        })
                                        db.delete(`final_ticket_${interaction.user.id}`)
                
                                    }
                                        
                                        break;
                
                    default:{
                        interaction.reply({content:`Choose a number from 1 to 5`})
                    }
                        break;
                }
            }



        if(interaction.customId === "ticket_assumir"){
            const tickets = await db.get(`ticket_${interaction.channel.id}`)
            const usuario = tickets.usuario
            const user = interaction.guild.members.cache.get(usuario)
            const motivo = tickets.motivo
            const codigo = tickets.codigo

            const user1 = interaction.guild.members.cache.get(interaction.user.id);
          const roleIdToCheck = ticket.config_principais.cargo_staff;
        
          const hasRequiredRole = user1.roles.cache.has(roleIdToCheck);;
        
          if (!hasRequiredRole) {
            await interaction.reply({ content: "You do not have permission to use this button.", flags: [Discord.MessageFlags.Ephemeral] });
            return;
          }

            db.set(`ticket_${interaction.channel.id}`, {
                usuario:usuario,
                motivo:motivo,
                codigo:codigo,
                staff:interaction.user.id
              })
              const staffUserId = interaction.user.id;

              const assumedData = readAssumedData();

              
              if (!assumedData[staffUserId]) {
                assumedData[staffUserId] = 0;
              }
        
              
              assumedData[staffUserId]++;
        
              
              saveAssumedData(assumedData);
              fs.writeFileSync("json/assumidos.json", JSON.stringify(assumedData, null, 2));



            function substituirVariaveis(texto, user, motivo, codigo) {
                return texto
                    .replace('{user}', user)
                    .replace('{motivo}', motivo)
                    .replace('{assumido}', `${interaction.user}`)
                    .replace('{codigo}', codigo);
            }

            const embeds = new Discord.EmbedBuilder()
            .setDescription(substituirVariaveis(config.config_dentro.texto, user, motivo, codigo))
            
            if(ticket.config_dentro.thumbnail){
                embeds.setImage(`${ticket.config_dentro.thumbnail}`)
            }
            

            user.send({
                embeds:[
                    new Discord.EmbedBuilder()
                    .setDescription(`O Staff: ${interaction.user}, Handled your ticket no canal: ${interaction.channel.url}`)
                ],
                components:[
                    new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.ButtonBuilder()
                        .setLabel("Ir para o Ticket")
                        .setStyle(5)
                        .setURL(`${interaction.channel.url}`)
                    )
                ]
            })

                interaction.update({
                    embeds:[
                        embeds
                    ],
                    components:[
                        new Discord.ActionRowBuilder()
                        .addComponents(
                            new Discord.ButtonBuilder()
                            .setCustomId("sair_ticket")
                            .setLabel("Sair do ticket")
                            .setStyle(Discord.ButtonStyle.Danger),
                            new Discord.ButtonBuilder()
                            .setCustomId("painel_member")
                            .setLabel("Painel Membro")
                            .setStyle(2),
                            new Discord.ButtonBuilder()
                            .setCustomId("painel_staff")
                            .setLabel("Painel Staff")
                            .setStyle(2),
                            new Discord.ButtonBuilder()
                            .setCustomId("ticket_assumir")
                            .setLabel("Assumir Ticket")
                            .setDisabled(true)
                            .setStyle(3),
                            new Discord.ButtonBuilder()
                            .setCustomId("finalization_ticket")
                            .setLabel("Finalizar Ticket")
                            .setStyle(Discord.ButtonStyle.Danger),
                        )
                    ]
                })

                const logs = interaction.guild.channels.cache.get(ticket.config_principais.channel_logs)


const configData = fs.readFileSync("json/assumidos.json", "utf-8");
const config1 = JSON.parse(configData);

const userId = interaction.user.id;


const quantidadeAssumido = config1[userId];


logs.send({
  content:`Um Ticket foi assumido`,
  embeds:[
      new Discord.EmbedBuilder()
      .addFields(
          {
              name:`Usuario`,
              value:`${interaction.user}`,
              inline:true
          },
          {
              name:`Canal`,
              value:`${interaction.channel.url}`,
              inline:true
          },
          {
              name:`Tickets assumidos`,
              value:`${quantidadeAssumido}`,
              inline:true
          }
      )
  ]
})
        }




        if( interaction.customId === "painel_member"){
            interaction.reply({
                content:`${interaction.user}`,
                embeds:[
                    new Discord.EmbedBuilder()
                    .setDescription("✅ | Ticket Panel opened successfully!")
                ], 
                flags: [Discord.MessageFlags.Ephemeral],
                components:[
                    new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.StringSelectMenuBuilder()
                        .setCustomId("painel_membro")
                        .setPlaceholder("Choose an option")
                        .addOptions(
                            {
                                label:"Call Staff",
                                description:"Chame algum staff!",
                                value:"Cham_Staff",
                            },
                            {
                                label:"Criar uma call",
                                description:"Crie uma call se for necessario!",
                                value:"call_create",
                            },
                            {
                                label:"Deletar sua call",
                                description:"Delete a call que foi criada!",
                                value:"del_call",
                            },
                        )
                    )
                ]
            })
        }

        if(interaction.isStringSelectMenu() && interaction.customId === "painel_membro"){
            const options = interaction.values[0]

            if(options === "Cham_Staff"){
                const tickets = await db.get(`ticket_${interaction.channel.id}`)
                const usuario = tickets.usuario
                const user = interaction.guild.members.cache.get(usuario)
                const motivo = tickets.motivo
                const codigo = tickets.codigo
                const staff = interaction.guild.members.cache.get(tickets.staff)

                if(interaction.user.id !== user.id) {
                    interaction.reply({
                        content:`Só o usuario: ${user}, pode usar esta função`
                    })
                }
                if(staff){
                    staff.send({
                        content:`The User: ${interaction.user}, is waiting for you, go attend`,
                        components:[
                            new Discord.ActionRowBuilder()
                            .addComponents(
                                new Discord.ButtonBuilder()
                                .setURL(interaction.channel.url)
                                .setLabel("Ir para o Ticket")
                                .setStyle(5)
                            )
                        ]
                    })

                    interaction.reply({
                        content:`Sent successfully`,
                        flags: [Discord.MessageFlags.Ephemeral]
                    })
                }else {
                    interaction.reply({
                        content:`No one handled your ticket yet!`,
                        flags: [Discord.MessageFlags.Ephemeral]
                    })
                }


            }

            if (options === "call_create") {
                const channel_find = await interaction.guild.channels.cache.find(
                  (c) =>
                    c.name ===
                    `📞-${interaction.user.username.toLowerCase().replace(/ /g, "-")}`
                );
        
                if (channel_find)
                  return interaction.update({
                    embeds: [
                      new Discord.EmbedBuilder().setDescription(
                        ` You already have an open call em ${channel_find}`
                      ),
                    ],
                    components: [
                      new Discord.ActionRowBuilder().addComponents(
                        new Discord.ButtonBuilder()
                          .setStyle(5)
                          .setLabel("Entrar na call")
                          .setURL(channel_find.url)
                      ),
                    ],
                    flags: [Discord.MessageFlags.Ephemeral],
                  });
        
        
                  
              const permissionOverwrites = [
                {
                  id: interaction.guild.id,
                  deny: [Discord.PermissionFlagsBits.ViewChannel],
                },
                {
                  id: interaction.user.id,
                  allow: [Discord.PermissionFlagsBits.ViewChannel, Discord.PermissionFlagsBits.SendMessages, Discord.PermissionFlagsBits.AttachFiles, Discord.PermissionFlagsBits.AddReactions],
                },
                {
                  id: ticket.config_principais.cargo_staff,
                  allow: [Discord.PermissionFlagsBits.ViewChannel, Discord.PermissionFlagsBits.SendMessages, Discord.PermissionFlagsBits.AttachFiles, Discord.PermissionFlagsBits.AddReactions],
                },
              ];
              
                  
        
                const channel = await interaction.guild.channels.create({
                  name: `📞-${interaction.user.username
                    .toLowerCase()
                    .replace(/ /g, "-")}`,
                  type: 2,
                  parent: interaction.channel.parent,
                  permissionOverwrites: permissionOverwrites,
                });
        
                interaction.update({
                  embeds: [
                    new Discord.EmbedBuilder().setDescription(
                      `Call created successfully em ${channel}`
                    ),
                  ],
                  components: [
                    new Discord.ActionRowBuilder().addComponents(
                      new Discord.ButtonBuilder()
                        .setStyle(5)
                        .setLabel("Entrar na call")
                        .setURL(channel.url)
                    ),
                  ],
                  flags: [Discord.MessageFlags.Ephemeral],
                });
              }

              if (options === "del_call") {
                const channel_find = await interaction.guild.channels.cache.find(
                  (c) =>
                    c.name ===
                    `📞-${interaction.user.username.toLowerCase().replace(/ /g, "-")}`
                );
        
                if (!channel_find)
                  return interaction.update({
                    embeds: [
                      new Discord.EmbedBuilder().setDescription(
                        `You do not have an open call!`
                      ),
                    ],
                    components: [],
                    flags: [Discord.MessageFlags.Ephemeral],
                  });
        
                await channel_find.delete();
        
                interaction.update({
                  embeds: [
                    new Discord.EmbedBuilder().setDescription(
                      `Call deleted successfully!`
                    ),
                  ],
                  components: [],
                  flags: [Discord.MessageFlags.Ephemeral],
                });
              }
        
        
        }





        if(interaction.customId === "sair_ticket"){
            const tickets = await db.get(`ticket_${interaction.channel.id}`)
            const user = tickets.usuario
            if(user !== interaction.user.id){
                interaction.reply({
                    content:`Only the user can leave <@${user}>`,
                    flags: [Discord.MessageFlags.Ephemeral]
                })
                return;
            }

            interaction.channel.edit({
                name:`closed-${interaction.user.username}`,
                permissionOverwrites: [
                    {
                  id: interaction.guild.id,
                  deny: [Discord.PermissionFlagsBits.ViewChannel],
                },
                {
                    id: interaction.user.id,
                    deny: [
                      Discord.PermissionFlagsBits.ViewChannel,
                      Discord.PermissionFlagsBits.SendMessages,
                      Discord.PermissionFlagsBits.AttachFiles,
                      Discord.PermissionFlagsBits.AddReactions,
                    ],
                  },{
                    id: ticket.config_principais.cargo_staff,
                    allow: [
                      Discord.PermissionFlagsBits.ViewChannel,
                      Discord.PermissionFlagsBits.SendMessages,
                      Discord.PermissionFlagsBits.AttachFiles,
                      Discord.PermissionFlagsBits.AddReactions,
                    ],
                  },
                ],
              });

            interaction.reply({
                content:`<@&${ticket.config_principais.cargo_staff}>`,
                embeds:[
                    new Discord.EmbedBuilder()
                    .setDescription("The ticket owner left, click the button below to finish the ticket")
                ],
                components:[
                    new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.ButtonBuilder()
                        .setCustomId("finalization_ticket")
                        .setLabel("Finalizar Ticket")
                        .setStyle(Discord.ButtonStyle.Danger),
                    )
                ]
            })
        }

    }}