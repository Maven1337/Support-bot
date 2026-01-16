const Discord = require("discord.js")

module.exports = {
  name: "gerenciar",
  description: "Manage your ticket",
  type: Discord.ApplicationCommandType.ChatInput,

  run: async (client, interaction) => {

    if (!interaction.member.permissions.has(Discord.PermissionFlagsBits.ManageMessages)) {
        interaction.reply({ content: `You don't have permission to use this command.`, ephemeral: true })
    } else {
        interaction.reply({
            content:`${interaction.user}`,
            embeds:[
                new Discord.EmbedBuilder()
                .setTitle("Manage your ticket!")
                .setDescription("🔐 - ticket: manage some ticket settings \n\n 🔔 - main: Change main settings")
            ],
            components:[
                new Discord.ActionRowBuilder()
                .addComponents(
                    new Discord.StringSelectMenuBuilder()
                    .setCustomId("gerenciamento_ticket")
                    .setPlaceholder("Modify something by selecting one of the options")
                    .addOptions(
                        {
                            label:"Ticket",
                            value:"ticket_selectmenu"
                        },
                        {
                            label:"main",
                            value:"principal_selectmeu"
                        }
                    )
                )
            ],
            ephemeral:true
        })
    }


  }
}