
const config = require("../config.js")
const ticket = require("../json/config.ticket.json")
const { ButtonBuilder, EmbedBuilder, StringSelectMenuBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder} = require("discord.js")
const fs = require("fs")

module.exports = {
    name: 'gerenciar',
    async execute(interaction, message, client) {
        if(interaction.isStringSelectMenu() && interaction.customId === "gerenciamento_ticket"){
            const options = interaction.values[0]
            const cargo = interaction.guild.roles.cache.get(ticket.config_principais.cargo_staff)
            const canal_logs = interaction.guild.channels.cache.get(ticket.config_principais.channel_logs)
            const canal_avaliação = interaction.guild.channels.cache.get(ticket.config_principais.channel_avaliation)
            const categoria_ticket = interaction.guild.channels.cache.get(ticket.config_principais.category_ticket)
            if(options === "principal_selectmeu"){
                interaction.update({
                    embeds:[
                        new EmbedBuilder()
                        .setTitle("Change main settings!")
                        .setDescription(`📕 ** | Cargo Staff:** ${cargo ?? `\`Not Defined\``} \n 🛠 **| Canal Logs:**${canal_logs ?? `\`Não Definido\` `}\n 🛠 **| Canal Avaliação:**${canal_avaliação ?? `\`Não Definido\` `}  \n 🛠 **| Categoria Ticket:**${categoria_ticket ?? `\`Não Definido\` `}`)
                    ],
                    components:[
                        new ActionRowBuilder()
                        .addComponents(
                            new StringSelectMenuBuilder()
                            .setPlaceholder("Change some main options")
                            .setCustomId("principal_1")
                            .addOptions(
                                {
                                    label:"Staff Role",
                                    description:"Change Staff role",
                                    value:"cargo_staff_alterar"
                                },
                                {
                                    label:"Logs Channel",
                                    description:"Change Logs Channel",
                                    value:"channel_logs_alterar"
                                },
                                {
                                    label:"Evaluation Channel",
                                    description:"Change evaluation",
                                    value:"channel_avaliation_alterar"
                                },
                                {
                                    label:"Ticket Category",
                                    description:"Change ticket id",
                                    value:"ticket_id_category"
                                },
                                {
                                    label:"Voltar",
                                    description:"Go back to options",
                                    value:"voltar_select"
                                },
                            )
                        )
                    ]
                })
            }
            if(options === "ticket_selectmenu"){
                interaction.update({
                    embeds:[
                        new EmbedBuilder()
                        .setTitle("Change some extra things in the ticket")
                        .setDescription(`Visual Modifications of the ticket(after opening ticket) 

Mention who opened ticket: {user} 
Display Ticket Code: {codigo} 
 Show who Handled Ticket: {assumido} 
 Show Ticket Reason: {motivo}`)
                    ],
                    components:[
                        new ActionRowBuilder()
                        .addComponents(
                            new StringSelectMenuBuilder()
                            .setCustomId("ticket_secundario")
                            .setPlaceholder("Change some of the options below")
                            .addOptions(
                                {
                                    label:"Change Ticket Panel",
                                    value:"alterar_painel"
                                },
                                {
                                    label:"Change thumbnail",
                                    value:"alterar_thumbnail"
                                },
                                {
                                    label:"Reset Options",
                                    value:"resetar"
                                },
                                {
                                    label:"Voltar",
                                    value:"voltar_select"
                                }
                            )
                        )
                    ]
                })
            }
        }

        if(interaction.isStringSelectMenu() && interaction.customId === "ticket_secundario"){
            const options = interaction.values[0]

            if( options === "alterar_painel"){
                const modal = new ModalBuilder().setCustomId("alterar_painel").setTitle("Change Panel")

                const text = new TextInputBuilder()
                .setCustomId("text_modal")
                .setLabel("Edit panel message")
                .setPlaceholder("Digite aqui ✏")
                .setStyle(2)
                .setValue(`${ticket.config_dentro.texto}`)
    
                modal.addComponents(new ActionRowBuilder().addComponents(text))
                
                return interaction.showModal(modal)
            }

            if( options === "alterar_thumbnail"){
                const modal = new ModalBuilder()
                .setCustomId("modal_alterar_thumb")
                .setTitle("Change thumbnail")

                const painel = new TextInputBuilder()
                .setCustomId("thumbnail_alterar")
                .setLabel("What will be the new image?")
                .setRequired(true)
                .setStyle(1)
                .setPlaceholder("Put some url!")

                modal.addComponents(new ActionRowBuilder().addComponents(painel))
                
                return interaction.showModal(modal)
            }

            if( options === "resetar"){
                ticket.config_dentro.texto = "👥 **| User:** {user} \n\n💻 **| Ticket Reason:** {motivo}  \n\n 🔐** | Ticket Code: {codigo} ** \n\n🔰 **| Information:** __*Welcome to your ticket! Wait until a **STAFF** attends to you, Avoid tagging multiple times to avoid punishments!*__ \n\n 🧰 **| Ticket Handled: **{assumido}"
                interaction.reply({
                    content:"Successfully reset!",
                    flags: [Discord.MessageFlags.Ephemeral]
                })

                fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));
            }

            


            if(options === "voltar_select") {
                interaction.update({
                    embeds:[
                        new EmbedBuilder()
                        .setTitle("Manage your ticket!")
                        .setDescription("🔐 - ticket: gerencie algumas coisas do ticket \n\n 🔔 - principais: Altere algumas coisas principais")
                    ],
                    components:[
                        new ActionRowBuilder()
                        .addComponents(
                            new StringSelectMenuBuilder()
                            .setCustomId("gerenciamento_ticket")
                            .setPlaceholder("Modify something by selecting one of the options")
                            .addOptions(
                                {
                                    label:"Ticket",
                                    value:"ticket_selectmenu"
                                },
                                {
                                    label:"principais",
                                    value:"principal_selectmeu"
                                }
                            )
                        )
                    ]
                })
            }
        }


        if(interaction.isStringSelectMenu() && interaction.customId === "principal_1"){
            const options = interaction.values[0]
            if(options === "cargo_staff_alterar") {
                const modal = new ModalBuilder().setCustomId("modal_cargo").setTitle("Role Management")

                const id = new TextInputBuilder()
                .setCustomId("id_cargo")
                .setLabel("Put the id of a role")
                .setPlaceholder("Digite aqui ✏")
                .setStyle(1)
    
                modal.addComponents(new ActionRowBuilder().addComponents(id))
                
                return interaction.showModal(modal)
                
            }
            if(options === "channel_logs_alterar") {
                const modal = new ModalBuilder()
                .setCustomId("modal_logs_alterar")
                .setTitle("Change logs channel")

                const id = new TextInputBuilder()
                .setCustomId("id_canal_logs")
                .setLabel("Put the id of the logs channel")
                .setStyle(1)
                .setValue(`${interaction.channel.id}`)

                modal.addComponents(new ActionRowBuilder().addComponents(id))
                
                return interaction.showModal(modal)
            }
            if(options === "ticket_id_category") {
                const modal = new ModalBuilder()
                .setCustomId("modal_category_alterar")
                .setTitle("Change category")

                const id = new TextInputBuilder()
                .setCustomId("id_category")
                .setLabel("Change the ticket category")
                .setStyle(1)
                .setPlaceholder("coloque um id")

                modal.addComponents(new ActionRowBuilder().addComponents(id))
                
                return interaction.showModal(modal)
            }
            if(options === "channel_avaliation_alterar") {
                const modal = new ModalBuilder()
                .setCustomId("modal_avaliation_alterar")
                .setTitle("Change evaluation channel")

                const id = new TextInputBuilder()
                .setCustomId("id_avaliation")
                .setLabel("Coloque o id de um canal")
                .setStyle(1)
                .setPlaceholder("coloque um id")

                modal.addComponents(new ActionRowBuilder().addComponents(id))
                
                return interaction.showModal(modal)
            }
            if(options === "voltar_select") {
                interaction.update({
                    embeds:[
                        new EmbedBuilder()
                        .setTitle("Manage your ticket!")
                        .setDescription("🔐 - ticket: gerencie algumas coisas do ticket \n\n 🔔 - principais: Altere algumas coisas principais")
                    ],
                    components:[
                        new ActionRowBuilder()
                        .addComponents(
                            new StringSelectMenuBuilder()
                            .setCustomId("gerenciamento_ticket")
                            .setPlaceholder("Modify something by selecting one of the options")
                            .addOptions(
                                {
                                    label:"Ticket",
                                    value:"ticket_selectmenu"
                                },
                                {
                                    label:"principais",
                                    value:"principal_selectmeu"
                                }
                            )
                        )
                    ]
                })
            }
        }

        if(interaction.isModalSubmit() && interaction.customId === "modal_avaliation_alterar"){
            const thumb = interaction.fields.getTextInputValue("id_avaliation");
            const canal = interaction.guild.channels.cache.get(thumb)

            if(!canal) {
                interaction.reply({ content:" este canal não Existe!", flags: [Discord.MessageFlags.Ephemeral]})
                return;
            }
            ticket.config_principais.channel_avaliation =  thumb

            fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));

            interaction.reply({
                content:`Evaluation channel changed successfully!`,
                flags: [Discord.MessageFlags.Ephemeral]
            })
        }



        if(interaction.isModalSubmit() && interaction.customId === "modal_category_alterar"){
            const thumb = interaction.fields.getTextInputValue("id_category");
            const canal = interaction.guild.channels.cache.get(thumb)

            if(!canal) {
                interaction.reply({ content:" This category does not exist!", flags: [Discord.MessageFlags.Ephemeral]})
                return;
            }
            ticket.config_principais.category_ticket =  thumb

            fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));

            interaction.reply({
                content:`Ticket category changed successfully!`,
                flags: [Discord.MessageFlags.Ephemeral]
            })
        }

        if(interaction.isModalSubmit() && interaction.customId === "modal_cargo"){
            const thumb = interaction.fields.getTextInputValue("id_cargo");
            const canal = interaction.guild.roles.cache.get(thumb)

            if(!canal) {
                interaction.reply({ content:" This role does not exist!", flags: [Discord.MessageFlags.Ephemeral]})
                return;
            }
            ticket.config_principais.cargo_staff =  thumb

            fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));

            interaction.reply({
                content:`Staff role changed successfully!`,
                flags: [Discord.MessageFlags.Ephemeral]
            })
        }



        if(interaction.isModalSubmit() && interaction.customId === "modal_logs_alterar"){
            const thumb = interaction.fields.getTextInputValue("id_canal_logs");
            const canal = interaction.guild.channels.cache.get(thumb)

            if(!canal) {
                interaction.reply({ content:" This channel does not exist!", flags: [Discord.MessageFlags.Ephemeral]})
                return;
            }
            ticket.config_principais.channel_logs =  thumb

            fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));

            interaction.reply({
                content:`Logs channel changed successfully!`,
                flags: [Discord.MessageFlags.Ephemeral]
            })
        }




        if(interaction.isModalSubmit() && interaction.customId === "alterar_painel"){
            const thumb = interaction.fields.getTextInputValue("text_modal");
            ticket.config_dentro.texto =  thumb

            fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));

            interaction.reply({
                content:`Panel changed successfully!`,
                flags: [Discord.MessageFlags.Ephemeral]
            })
        }


        if(interaction.isModalSubmit() && interaction.customId === "modal_alterar_thumb"){
            const thumb = interaction.fields.getTextInputValue("thumbnail_alterar");
            ticket.config_dentro.thumbnail =  thumb

            fs.writeFileSync('json/config.ticket.json', JSON.stringify(ticket));

            interaction.reply({
                content:`Thumbnail changed successfully!`,
                flags: [Discord.MessageFlags.Ephemeral]
            })
        }
    }}