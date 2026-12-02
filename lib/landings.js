import { readFileSync } from "node:fs";
// Pages d'atterrissage pour Google (une par recherche visée : « mariage en direct », « faire-part en ligne »…).
// Rendues côté serveur (lisibles par Google sans JavaScript), avec FAQ, fil d'Ariane et données structurées.
// Titre et description restent modifiables depuis Admin → Réglages → Référencement.

export const LANDINGS = {
  "reseau-social-evenementiel": {
    label: "Réseau social événementiel",
    title: "Réseau social événements : le réseau social événementiel gratuit — MaFeliza",
    description: "MaFeliza, le réseau social des événements : faire-part, live, photos des invités, livre d'or, stories et réels, au même endroit. Gratuit, sans pub, en 15 langues.",
    h1: "Réseau social événements : MaFeliza, de l'invitation aux souvenirs",
    intro: "MaFeliza est un réseau social d'événements : mariage, anniversaire, baptême, fiançailles, remise de diplôme… Les réseaux sociaux classiques mélangent tout et montrent vos photos à des inconnus. MaFeliza est un réseau social pensé pour un seul moment : votre événement. Vos proches s'y retrouvent avant, pendant et après la fête, et vous choisissez qui voit quoi.",
    image: "/img/demo/live-mariage-3.jpg",
    blocks: [
      ["💌 Avant : le faire-part et les réponses", "Un faire-part élégant envoyé par WhatsApp, SMS ou email. Les invités répondent en un clic, suivent le compte à rebours et ajoutent la date à leur agenda."],
      ["🔴 Pendant : le live et les photos des invités", "Un proche filme avec son téléphone : ceux qui ne peuvent pas venir suivent en direct, réagissent et écrivent dans le chat. Les invités partagent leurs photos, qui défilent sur le mur photo."],
      ["✨ Après : le replay, le livre d'or et le film souvenir", "Le replay reste disponible, le livre d'or réunit messages, photos, vidéos et vocaux, et un film souvenir se crée tout seul avec les meilleurs moments."],
      ["🔒 Privé ou public, c'est vous qui décidez", "Événement public, visible avec le lien, ou protégé par un code : vos souvenirs ne sont montrés qu'aux personnes que vous invitez. Pas de publicité, pas de revente de données."],
      ["🎬 Stories, réels et fil d'actualité", "Comme sur les réseaux que vous connaissez : stories de 24 h, réels vidéo, fil d'actualité de vos événements et de ceux de vos proches, favoris et messages privés."],
      ["🌍 Toute la famille, partout dans le monde", "15 langues et traduction automatique du chat : la famille à l'étranger participe aussi. Un mode simple, tout en grand, est prévu pour les grands-parents."],
    ],
    steps: ["Créez votre événement gratuitement (2 minutes).", "Partagez le lien ou le faire-part avec vos proches.", "Le jour J : live, photos des invités, réactions et mur photo.", "Après : replay, livre d'or et film souvenir à garder."],
    faq: [
      ["Quel réseau social utiliser pour ses événements ?", "Un réseau social dédié aux événements comme MaFeliza : il réunit faire-part, réponses des invités, live, photos partagées, livre d'or et replay sur une seule page privée, ce que ne font pas les réseaux sociaux généralistes."],
      ["Qu'est-ce qu'un réseau social événementiel ?", "C'est un réseau social organisé autour d'un événement (mariage, anniversaire, baptême…) plutôt qu'autour d'un profil : tous les invités partagent au même endroit invitations, photos, vidéos, messages et live, avant, pendant et après la fête."],
      ["En quoi MaFeliza est différent de Facebook ou Instagram ?", "Vos contenus restent entre vos invités, sans publicité ni algorithme. Tout est réuni sur la page de l'événement : faire-part, réponses, live, photos, livre d'or et replay, ce que les réseaux classiques ne proposent pas."],
      ["Est-ce gratuit ?", "Oui, créer un événement, inviter, diffuser en direct et recevoir les photos des invités est gratuit. Des options Premium existent pour garder le replay plus longtemps."],
      ["Mes invités doivent-ils créer un compte ?", "Non. Ils ouvrent le lien reçu et participent tout de suite : photos, livre d'or, live. Un compte n'est utile que pour créer ses propres événements."],
      ["Y a-t-il une application ?", "Oui, MaFeliza est disponible sur l'App Store (iPhone, iPad) et sur Google Play (Android). Le site fonctionne aussi directement dans le navigateur, sans rien installer."],
    ],
  },
  "reseau-social-mariage": {
    label: "Réseau social mariage",
    title: "Réseau social de mariage : faire-part, live, photos des invités — MaFeliza",
    description: "Le réseau social privé de votre mariage : faire-part, réponses des invités, mariage en direct, photos partagées, livre d'or et film souvenir. Gratuit et sans pub.",
    h1: "Le réseau social privé de votre mariage",
    intro: "Un seul lien pour tout votre mariage : vos invités y trouvent le faire-part, le programme et le lieu, répondent en un clic, suivent la cérémonie en direct s'ils sont loin, partagent leurs photos et laissent un mot dans le livre d'or.",
    image: "/img/demo/mariage-3.jpg",
    blocks: [
      ["💍 Un faire-part qui donne envie", "Photo du couple, compte à rebours, programme de la journée et réponse en un clic : les invités ont toutes les infos sur leur téléphone."],
      ["📸 Toutes les photos des invités au même endroit", "Fini les photos éparpillées dans 20 groupes WhatsApp : chaque invité ajoute les siennes, elles apparaissent sur le mur photo pendant la soirée et restent dans votre album."],
      ["🔴 Le « oui » en direct pour ceux qui sont loin", "Un proche filme avec son téléphone : grands-parents et amis à l'étranger vivent la cérémonie en direct et vous envoient leurs messages."],
      ["✍️ Un livre d'or et un film souvenir", "Messages écrits, vidéos, vocaux et capsules à ouvrir plus tard ; un film souvenir se monte automatiquement avec les meilleurs moments."],
    ],
    steps: ["Créez votre mariage sur MaFeliza (gratuit).", "Envoyez le faire-part avec le lien à vos invités.", "Le jour J : live, photos des invités et mur photo.", "Gardez le replay, le livre d'or et le film souvenir."],
    faq: [
      ["Pourquoi un réseau social pour son mariage ?", "Pour réunir au même endroit tout ce qui est d'habitude éparpillé : invitations, réponses, informations pratiques, photos des invités, vidéos et messages, et pour inclure les proches qui ne peuvent pas venir grâce au live."],
      ["Notre mariage sera-t-il visible par tout le monde ?", "Seulement si vous le voulez. Vous pouvez le rendre visible uniquement avec le lien, ou le protéger par un code d'accès donné à vos invités."],
      ["Comment les invités partagent-ils leurs photos ?", "Depuis le lien du mariage ou en scannant le QR code affiché sur le mur photo : en deux touches, sans application ni compte."],
      ["Combien ça coûte ?", "Créer votre mariage, envoyer le faire-part, diffuser en direct et recevoir les photos est gratuit."],
    ],
  },
  "mariage-en-direct": {
    label: "Mariage en direct",
    title: "Diffuser son mariage en direct gratuitement — MaFeliza",
    description: "Filmez votre mariage avec un simple téléphone et partagez-le en direct avec les proches qui ne peuvent pas venir. Replay, livre d'or et photos inclus.",
    h1: "Diffusez votre mariage en direct, depuis un simple téléphone",
    intro: "Grands-parents trop loin, amis à l'étranger, cousins malades : avec MaFeliza, ceux qui ne peuvent pas venir vivent votre « oui » en direct, sans installer d'application.",
    image: "/img/demo/live-mariage.jpg",
    blocks: [
      ["📱 Un téléphone suffit", "Un proche ouvre l'espace caméraman avec un code et filme la cérémonie. Pas de matériel, pas de compte YouTube, pas de réglages compliqués."],
      ["👵 Simple pour les seniors", "Les invités à distance cliquent sur le lien reçu par SMS ou WhatsApp et la vidéo démarre. Un mode « grands-parents » affiche tout en grand."],
      ["🎬 Replay envoyé automatiquement", "À la fin du live, le replay est enregistré et envoyé par email à tous vos invités. Ils peuvent revoir la cérémonie quand ils veulent."],
      ["💬 Ils participent à distance", "Réactions en direct, messages au livre d'or, photos partagées : les proches éloignés font vraiment partie de la fête."],
    ],
    steps: ["Créez votre mariage sur MaFeliza (gratuit, 2 minutes).", "Envoyez le faire-part avec le lien à vos invités.", "Le jour J, un proche filme avec le code caméraman.", "Le replay part automatiquement à la fin du live."],
    faq: [
      ["Est-ce que c'est gratuit ?", "Oui, créer un événement et diffuser votre mariage en direct est gratuit. Des options Premium existent pour retirer la signature MaFeliza et garder le replay plus longtemps."],
      ["Faut-il installer une application ?", "Non. Les invités regardent depuis leur navigateur, sur téléphone, tablette ou ordinateur. Le caméraman utilise aussi son navigateur."],
      ["Mon mariage sera-t-il visible par tout le monde ?", "Non, si vous le souhaitez. Un événement privé n'est accessible qu'avec le lien et le code d'accès que vous donnez à vos invités."],
      ["Combien de temps le replay reste-t-il disponible ?", "Le replay reste en ligne plusieurs jours en version gratuite, et plus longtemps avec Premium. Vous pouvez aussi le retirer à tout moment."],
    ],
  },
  "faire-part-en-ligne": {
    label: "Faire-part en ligne",
    title: "Faire-part en ligne gratuit à envoyer par WhatsApp — MaFeliza",
    description: "Créez un faire-part numérique élégant en 2 minutes : mariage, baptême, anniversaire. Envoi par WhatsApp, SMS ou email, réponses des invités en un clic.",
    h1: "Un faire-part en ligne élégant, prêt à envoyer en 2 minutes",
    intro: "Choisissez un style, ajoutez une photo et votre texte : votre faire-part numérique est prêt à être partagé sur WhatsApp, par SMS ou par email. Vos invités répondent en un clic.",
    image: "/img/demo/mariage-porte.jpg",
    blocks: [
      ["🎨 Des styles soignés", "Classique, moderne, élégant ou fleuri : chaque style s'adapte à votre photo et à votre événement, avec des textes déjà rédigés que vous pouvez modifier."],
      ["📲 Partage en une touche", "Le faire-part s'envoie en image avec son lien juste en dessous, idéal pour WhatsApp. Un QR code permet aussi de l'imprimer."],
      ["✅ Réponses des invités (RSVP)", "Vos invités indiquent s'ils viennent, combien ils seront, et vous recevez chaque réponse par email et notification."],
      ["🌱 Zéro papier, zéro frais d'envoi", "Pas d'impression ni de timbres : modifiez la date ou le lieu à tout moment, tout le monde voit la dernière version."],
    ],
    steps: ["Créez votre événement gratuitement.", "Choisissez le style et la photo du faire-part.", "Partagez-le sur WhatsApp, par SMS ou email.", "Suivez les réponses de vos invités en direct."],
    faq: [
      ["Le faire-part en ligne est-il gratuit ?", "Oui, la création et l'envoi du faire-part sont gratuits, sans limite d'invités."],
      ["Puis-je l'envoyer sur WhatsApp ?", "Oui. MaFeliza génère une belle image du faire-part avec le lien juste en dessous, prête à envoyer dans une conversation WhatsApp."],
      ["Mes invités doivent-ils créer un compte ?", "Non. Ils ouvrent le lien et peuvent répondre directement, sans inscription."],
      ["Puis-je l'imprimer aussi ?", "Oui, le faire-part contient un QR code : imprimé, il renvoie vers la page de l'événement."],
    ],
  },
  "modeles-faire-part": {
    label: "Modèles de faire-part",
    title: "Modèles de faire-part : mariage, baptême, anniversaire — MaFeliza",
    description: "Créez votre faire-part en quelques minutes : mariage, naissance, baptême, anniversaire. Modèles élégants, envoi par WhatsApp, SMS ou email, version à imprimer avec QR code.",
    h1: "Votre faire-part, en ligne et à imprimer",
    intro: "Mariage, naissance, baptême, anniversaire, remise de diplôme : choisissez un modèle, ajoutez votre photo et votre texte. Votre faire-part s'envoie en un lien et s'imprime avec un QR code qui mène vos invités à la page de l'événement.",
    image: "/img/demo/mariage-porte.jpg",
    blocks: [
      ["💌 Des modèles pour chaque occasion", "Faire-part de mariage, de naissance, de baptême, d'anniversaire ou de fiançailles : un style élégant, votre photo, vos couleurs et votre texte."],
      ["📲 Envoyé en un lien", "Partagez-le par WhatsApp, SMS, email ou Messenger. Vos invités l'ouvrent sur leur téléphone, sans application ni compte."],
      ["🖨️ Une version papier avec QR code", "Imprimez votre faire-part chez vous ou chez l'imprimeur : le QR code renvoie vers le programme, le lieu et les réponses."],
      ["✅ Les réponses arrivent toutes seules", "Présent, absent, nombre de personnes, message : vous suivez la liste en temps réel, sans relancer chacun."],
    ],
    steps: ["Créez votre événement et choisissez un modèle de faire-part.", "Ajoutez votre photo, la date, le lieu et votre texte.", "Envoyez le lien ou imprimez la version avec QR code.", "Suivez les réponses de vos invités en direct."],
    faq: [
      ["Comment faire un faire-part ?", "Sur MaFeliza, créez votre événement, choisissez un modèle, ajoutez une photo et votre texte : le faire-part est prêt en quelques minutes, à envoyer en lien ou à imprimer."],
      ["Quel texte mettre sur un faire-part de mariage ?", "Les prénoms des mariés, la date, l'heure et le lieu de la cérémonie, une phrase d'invitation et la date limite de réponse. MaFeliza ajoute le programme et le plan automatiquement."],
      ["Peut-on imprimer le faire-part ?", "Oui : une version à imprimer est fournie, avec un QR code qui renvoie vos invités vers la page de l'événement."],
      ["Quand envoyer les faire-part ?", "Pour un mariage, 2 à 3 mois avant (après un « save the date » 6 à 12 mois avant). Pour un anniversaire ou un baptême, 3 à 6 semaines avant suffisent."],
    ],
  },
  "faire-part-gratuit": {
    label: "Faire-part gratuit",
    title: "Faire-part gratuit en ligne, sans pub — MaFeliza",
    description: "Faire-part 100 % gratuit : mariage, naissance, baptême, anniversaire. Sans pub, sans abonnement, sans filigrane. Envoi illimité par WhatsApp, SMS ou email.",
    h1: "Un faire-part gratuit, vraiment",
    intro: "Pas d'essai limité, pas de filigrane, pas de publicité : sur MaFeliza, créer et envoyer votre faire-part est gratuit, quel que soit le nombre d'invités.",
    image: "/img/demo/mariage-3.jpg",
    blocks: [
      ["🎁 Gratuit et sans filigrane", "Votre faire-part est à votre nom, sans logo imposé ni publicité. Aucune carte bancaire demandée."],
      ["♾️ Envoi illimité", "Partagez le lien avec autant d'invités que vous voulez, par WhatsApp, SMS, email ou réseaux sociaux."],
      ["🖨️ À imprimer aussi", "Téléchargez la version papier avec QR code et imprimez-la vous-même : vous ne payez que l'impression."],
      ["🎉 Bien plus qu'un faire-part", "Réponses des invités, programme, plan d'accès, live du jour J, photos partagées et livre d'or : tout est inclus, gratuitement."],
    ],
    steps: ["Créez votre compte gratuit (2 minutes).", "Choisissez un modèle et personnalisez votre faire-part.", "Envoyez-le à vos invités par lien ou QR code.", "Recevez les réponses et les photos sur la même page."],
    faq: [
      ["Le faire-part est-il vraiment gratuit ?", "Oui. Créer, personnaliser, envoyer et imprimer votre faire-part est gratuit, sans abonnement ni carte bancaire."],
      ["Y a-t-il de la publicité ?", "Non. MaFeliza n'affiche aucune publicité, ni à vous ni à vos invités."],
      ["Combien d'invités puis-je inviter ?", "Autant que vous voulez : l'envoi par lien est illimité."],
      ["Quels faire-part puis-je créer gratuitement ?", "Mariage, fiançailles, naissance, baptême, communion, anniversaire, remise de diplôme et toutes vos fêtes."],
    ],
  },
  "faire-part-mariage": {
    label: "Faire-part de mariage",
    title: "Faire-part de mariage en ligne gratuit et élégant — MaFeliza",
    description: "Faire-part de mariage en ligne : photo du couple, programme, plan d'accès, réponses des invités en un clic et version à imprimer avec QR code. Gratuit, sans pub.",
    h1: "Le faire-part de mariage en ligne qui simplifie tout",
    intro: "Un faire-part de mariage élégant, envoyé en un lien : vos invités découvrent votre photo, la date, le lieu et le programme, répondent en un clic, puis retrouvent tout le jour J (itinéraire, live pour ceux qui sont loin, album photo partagé). Et pour les grands-parents, une version papier avec QR code.",
    image: "/img/demo/alliances.jpg",
    blocks: [
      ["💍 Un faire-part à votre image", "Photo du couple, style, couleurs et texte personnalisé : le faire-part reprend l'ambiance de votre mariage, du chic classique au bohème. Vous pouvez le modifier à tout moment, même après l'envoi."],
      ["📲 Envoyé en un lien, reçu partout", "WhatsApp, SMS, email ou Messenger : vos invités ouvrent le faire-part sur leur téléphone, sans application ni compte. Horaires, lieu et infos pratiques restent à jour, au même endroit."],
      ["✅ Les réponses des invités, sans relance", "Je viens, peut-être ou non, nombre de personnes et un petit mot (allergies, arrivée tardive…) : chaque réponse arrive dans votre espace. Vous savez qui vient, pour le traiteur et le plan de table."],
      ["🖨️ Une version papier avec QR code", "Pour ceux qui préfèrent le papier, imprimez le faire-part : le QR code mène à la page du mariage, avec le programme, l'itinéraire, le live et l'album photo."],
    ],
    steps: ["Créez votre mariage sur MaFeliza : prénoms, date et lieu (2 minutes).", "Personnalisez le faire-part : photo, style et texte.", "Envoyez le lien à vos invités ou imprimez la version avec QR code.", "Suivez les réponses, puis partagez le live et l'album le jour J."],
    faq: [
      ["Quand envoyer les faire-part de mariage ?", "Idéalement 3 mois avant le mariage, et 4 à 6 mois avant pour un mariage à l'étranger ou sur un week-end prolongé. Un « save the date » peut partir 6 à 12 mois avant pour bloquer la date."],
      ["Que doit contenir un faire-part de mariage ?", "Les prénoms des mariés (et souvent ceux des parents), la date, l'heure et le lieu de la cérémonie, le lieu de la réception, une date limite de réponse et la façon de répondre. Sur MaFeliza, le programme détaillé et l'itinéraire s'ajoutent à la page du mariage."],
      ["Un faire-part de mariage en ligne, est-ce bien vu ?", "Oui, c'est devenu courant : il arrive instantanément, évite le papier et permet de répondre en un clic. Beaucoup de couples envoient le lien à tous leurs invités et une version imprimée aux grands-parents."],
      ["Combien coûte le faire-part de mariage sur MaFeliza ?", "Rien : création, personnalisation, envoi illimité et réponses des invités sont gratuits, sans publicité. Vous ne payez que l'impression si vous choisissez la version papier."],
    ],
  },
  "texte-faire-part-mariage": {
    label: "Texte de faire-part de mariage",
    title: "Texte de faire-part de mariage : 8 exemples à copier — MaFeliza",
    description: "Exemples de textes de faire-part de mariage à copier : classique, moderne, romantique, humoristique, religieux, à l'étranger. Mentions indispensables et conseils.",
    h1: "Texte de faire-part de mariage : exemples et conseils",
    intro: "Vous cherchez les bons mots pour annoncer votre mariage ? Voici des exemples de textes de faire-part à copier et à adapter, du plus classique au plus décalé, avec les mentions à ne pas oublier pour que vos invités aient toutes les informations.",
    image: "/img/demo/alliances-2.jpg",
    examplesTitle: "8 exemples de textes à copier",
    examples: [
      ["Classique, au nom des parents", "M. et Mme Martin et M. et Mme Diallo ont la joie de vous annoncer le mariage de leurs enfants Léa et Samuel. La cérémonie sera célébrée le samedi 12 juin 2027 à 15 h à la mairie de Lyon 6e, et sera suivie d'une réception au Domaine des Roses. Merci de nous répondre avant le 1er mai."],
      ["Simple et moderne", "Léa & Samuel se marient ! Nous serions heureux de vous compter parmi nous le samedi 12 juin 2027 à 15 h, à la mairie de Lyon 6e, puis pour fêter ça au Domaine des Roses. Réponse souhaitée avant le 1er mai."],
      ["Romantique", "Après sept années de complicité, nous avons décidé de nous dire oui. Nous serions heureux de partager ce moment avec vous le samedi 12 juin 2027 à 15 h, à la mairie de Lyon 6e. La fête se poursuivra au Domaine des Roses, jusqu'au bout de la nuit."],
      ["Avec humour", "Après mûre réflexion (et quelques années d'essai), nous avons décidé de rendre les choses officielles ! Rendez-vous le samedi 12 juin 2027 à 15 h à la mairie de Lyon 6e, puis au Domaine des Roses pour danser. Tenue correcte exigée, bonne humeur obligatoire."],
      ["Religieux", "Léa et Samuel, ainsi que leurs familles, ont la joie de vous inviter à la célébration de leur mariage le samedi 12 juin 2027 à 15 h, en l'église Saint-Pothin de Lyon. Une réception suivra au Domaine des Roses."],
      ["En petit comité", "Nous nous marions en toute intimité le 12 juin 2027. Parce que vous comptez beaucoup pour nous, nous serions heureux de vous retrouver ce soir-là pour un dîner au Domaine des Roses, à partir de 19 h."],
      ["Mariage à l'étranger", "Léa & Samuel se marient sous le soleil de Marrakech ! Nous vous attendons le samedi 12 juin 2027 pour la cérémonie à 17 h, suivie d'un dîner sous les étoiles. Vols, hôtels et programme : toutes les informations pratiques sont sur notre page."],
      ["Pour les proches qui suivront à distance", "Vous ne pourrez pas être à nos côtés le 12 juin ? Suivez la cérémonie en direct depuis notre page à partir de 15 h, et laissez-nous un mot dans le livre d'or. Vous serez avec nous, où que vous soyez."],
    ],
    blocks: [
      ["📝 Les mentions indispensables", "Les prénoms des mariés, la date et l'heure, l'adresse de la cérémonie et de la réception, la date limite de réponse et la façon de répondre. Ajoutez un contact pour les questions de dernière minute."],
      ["👨‍👩‍👧 Au nom des parents ou du couple ?", "La formule traditionnelle place les parents en premier (« M. et Mme… ont la joie de vous annoncer… »). Les couples qui organisent eux-mêmes leur mariage écrivent souvent en leur propre nom, plus simplement."],
      ["🎯 Le bon ton", "Le texte donne le ton de la journée : chic pour une réception classique, léger pour une fête entre amis. Restez cohérents avec le style du faire-part et du lieu."],
      ["📅 Les détails à part", "Programme, hébergement, dress code, liste de mariage ou cagnotte encombrent un faire-part papier. Sur MaFeliza, ils vont sur la page du mariage, que vous mettez à jour à tout moment."],
    ],
    steps: ["Choisissez un exemple de texte et adaptez-le à votre mariage.", "Collez-le dans votre faire-part MaFeliza, avec votre photo.", "Envoyez le lien à vos invités ou imprimez la version avec QR code.", "Recevez les réponses en un clic, sans relancer."],
    faq: [
      ["Faut-il écrire « ont la joie » ou « ont le plaisir » ?", "Les deux sont corrects. « Ont la joie de vous annoncer » est la formule la plus courante pour annoncer le mariage ; « ont le plaisir de vous inviter » convient bien pour l'invitation à la réception."],
      ["Comment écrire la date sur un faire-part de mariage ?", "En toutes lettres pour un style classique (« le samedi douze juin deux mille vingt-sept »), en chiffres pour un style moderne. Indiquez toujours le jour de la semaine en plus de la date."],
      ["Comment dire que les enfants ne sont pas invités ?", "Avec tact : nommez précisément les invités dans votre message ou sur l'enveloppe, et ajoutez si besoin une phrase comme « Nous avons choisi de célébrer cette journée entre adultes »."],
      ["Où indiquer la liste de mariage ou la cagnotte ?", "Plutôt pas sur le faire-part lui-même. Sur MaFeliza, ajoutez le lien de votre cagnotte à la page du mariage : vos invités le trouvent facilement, sans qu'il soit mis en avant."],
    ],
  },
  "save-the-date": {
    label: "Save the date",
    title: "Save the date en ligne gratuit pour votre mariage — MaFeliza",
    description: "Envoyez votre save the date en un lien : photo, date, compte à rebours et ajout à l'agenda en un clic. Puis le faire-part, sur la même page. Gratuit et sans pub.",
    h1: "Votre save the date en ligne, envoyé en un lien",
    intro: "Bloquez la date dans l'agenda de vos proches des mois à l'avance : un save the date avec votre photo, la date et la ville, un compte à rebours et un bouton « Ajouter à l'agenda ». Quand tout est prêt, la même page devient votre faire-part.",
    image: "/img/demo/mariage-3.jpg",
    blocks: [
      ["📅 Ajouté à l'agenda en un clic", "Vos invités enregistrent la date dans le calendrier de leur téléphone directement depuis le save the date. Plus d'excuse pour oublier !"],
      ["⏳ Un compte à rebours", "La page affiche les jours restants avant le grand jour : un petit rendez-vous que vos proches aiment retrouver en attendant la fête."],
      ["💌 Du save the date au faire-part", "Pas besoin de tout refaire : quand le programme est prêt, complétez la page et envoyez le faire-part avec la demande de réponse. Le lien reste le même."],
      ["🌍 Idéal quand les invités viennent de loin", "Annoncer la date tôt laisse le temps de poser des congés et de réserver vols et hôtels. Les informations pratiques s'ajoutent à la page au fil de l'organisation."],
    ],
    steps: ["Créez votre événement avec la date et la ville.", "Ajoutez votre plus belle photo et quelques mots.", "Envoyez le lien par WhatsApp, SMS ou email.", "Complétez la page et envoyez le faire-part le moment venu."],
    faq: [
      ["Quand envoyer un save the date ?", "Entre 6 et 12 mois avant le mariage. Visez plutôt 12 mois pour un mariage à l'étranger ou pendant les vacances scolaires."],
      ["Le save the date remplace-t-il le faire-part ?", "Non : il annonce seulement la date. Le faire-part suit environ 3 mois avant, avec le lieu, l'heure et la demande de réponse. Sur MaFeliza, c'est la même page, complétée au fur et à mesure."],
      ["Faut-il envoyer un save the date à tous les invités ?", "Seulement aux personnes que vous êtes certains d'inviter : un save the date engage autant qu'une invitation."],
      ["Que mettre sur un save the date ?", "Vos prénoms, la date, la ville ou la région, et la mention « invitation à suivre ». Une belle photo du couple fait le reste."],
    ],
  },
  "qr-code-photos-mariage": {
    label: "QR code photos de mariage",
    title: "QR code photos de mariage : les photos des invités — MaFeliza",
    description: "Un QR code sur les tables et vos invités ajoutent leurs photos et vidéos de mariage en deux touches, sans application. Toutes réunies dans un album privé. Gratuit.",
    h1: "Un QR code pour récupérer toutes les photos de votre mariage",
    intro: "Les plus belles photos de votre mariage sont dans les téléphones de vos invités. Avec MaFeliza, un QR code posé sur les tables ou au bar suffit : chacun ajoute ses photos et vidéos en deux touches, et vous les retrouvez toutes dans le même album.",
    image: "/img/demo/live-mariage-2.jpg",
    blocks: [
      ["📱 Scanné en deux secondes", "Les invités scannent le QR code avec l'appareil photo de leur téléphone et ajoutent leurs photos et vidéos, sans application ni inscription."],
      ["🖨️ Des affiches prêtes à imprimer", "MaFeliza crée des affiches et des cartes avec votre QR code, en plusieurs formats, pour les tables, l'entrée ou le coin photobooth."],
      ["📺 Le mur photo en direct", "Affichez le mur photo sur un écran ou une télévision : les photos des invités apparaissent au fil de la soirée. Effet garanti !"],
      ["💾 Tout récupérer après la fête", "Les photos et vidéos restent dans l'album de votre mariage. Téléchargez-les toutes en une fois, et revivez la journée avec le film souvenir créé automatiquement."],
    ],
    steps: ["Créez votre mariage sur MaFeliza (gratuit).", "Imprimez l'affiche avec votre QR code.", "Le jour J, vos invités scannent et ajoutent leurs photos.", "Téléchargez l'album complet après le mariage."],
    faq: [
      ["Les invités doivent-ils installer une application ?", "Non. Le QR code ouvre une page web : il suffit de choisir ses photos ou vidéos et de les envoyer. L'application MaFeliza reste disponible pour ceux qui le souhaitent."],
      ["Qui peut voir les photos ?", "Seulement les personnes qui ont le lien de votre mariage. Pour plus de discrétion, rendez l'événement privé : un code d'accès est alors demandé."],
      ["Et les invités sans smartphone ?", "Ils peuvent envoyer leurs photos plus tard, depuis un ordinateur, avec le lien du mariage."],
      ["Combien ça coûte ?", "C'est gratuit : création du mariage, QR code, affiches, album partagé et mur photo, sans publicité."],
    ],
  },
  "reponses-invites-mariage": {
    label: "Réponses des invités (RSVP)",
    title: "RSVP mariage : les réponses des invités en ligne — MaFeliza",
    description: "Vos invités répondent au faire-part en un clic : présent, absent, nombre de personnes et un mot. Vous suivez la liste en temps réel, sans tableur ni relances.",
    h1: "Les réponses de vos invités, sans tableur ni relances",
    intro: "Fini les relances par message et le tableur à tenir à jour : avec MaFeliza, vos invités répondent directement depuis le faire-part en ligne, et la liste se remplit toute seule.",
    image: "/img/demo/mariage-4.jpg",
    blocks: [
      ["✅ Une réponse en un clic", "Je viens, peut-être ou non : vos invités répondent depuis le faire-part, précisent le nombre de personnes et peuvent laisser un message (allergies, arrivée tardive…)."],
      ["📊 La liste à jour en temps réel", "Chaque réponse apparaît dans votre espace, avec le nombre de personnes attendues : de quoi préparer le traiteur, le plan de table et le nombre de chaises."],
      ["🔔 Prévenus à chaque réponse", "Une notification vous signale chaque nouvelle confirmation : vous savez tout de suite qui sera là."],
      ["📅 Des invités qui n'oublient pas", "Après avoir répondu, vos invités ajoutent la date à leur agenda et retrouvent toutes les informations pratiques sur la page du mariage."],
    ],
    steps: ["Créez votre mariage et votre faire-part en ligne.", "Envoyez le lien à vos invités.", "Ils répondent en un clic, sans créer de compte.", "Suivez la liste des réponses en temps réel."],
    faq: [
      ["Que veut dire RSVP ?", "C'est l'abréviation de « Répondez s'il vous plaît » : la demande de confirmation de présence faite aux invités. En ligne, la réponse se fait en un clic depuis le faire-part."],
      ["Quelle date limite de réponse fixer ?", "En général 4 à 6 semaines avant le mariage : vous avez ainsi le temps de confirmer le nombre de couverts au traiteur et de préparer le plan de table."],
      ["Les invités doivent-ils créer un compte ?", "Non : ils répondent avec leur prénom, directement depuis le lien du faire-part."],
      ["Un invité peut-il changer sa réponse ?", "Oui, depuis le même téléphone : il modifie sa réponse et votre liste se met à jour automatiquement."],
    ],
  },
  "fiancailles": {
    label: "Fiançailles",
    title: "Fiançailles : faire-part en ligne, live et photos — MaFeliza",
    description: "Annoncez vos fiançailles avec un faire-part en ligne et partagez la fête en direct avec ceux qui sont loin. Photos des invités et livre d'or inclus. Gratuit.",
    h1: "Annoncez vos fiançailles et partagez la fête",
    intro: "Elle a dit oui (ou il a dit oui) ! Annoncez la nouvelle à toute la famille en un lien, invitez vos proches à la fête de fiançailles et partagez ce moment en direct avec ceux qui ne peuvent pas venir.",
    image: "/img/demo/alliances.jpg",
    blocks: [
      ["💌 Un faire-part de fiançailles", "Votre photo, la date et le lieu de la fête, et un mot pour vos proches : le faire-part se partage par WhatsApp, SMS ou email, et vos invités répondent en un clic."],
      ["🔴 La fête en direct", "Un proche filme avec son téléphone : grands-parents et amis à l'étranger suivent la soirée en direct et vous envoient leurs messages."],
      ["📸 Les photos de tous les invités", "Chacun ajoute ses photos et vidéos dans l'album de vos fiançailles, en scannant un QR code ou depuis le lien."],
      ["✍️ Un livre d'or à garder", "Messages, vidéos et vocaux de vos proches restent dans votre livre d'or numérique, en attendant le mariage."],
    ],
    steps: ["Créez vos fiançailles sur MaFeliza (gratuit).", "Envoyez le faire-part à vos proches.", "Le jour de la fête : live, photos et livre d'or.", "Gardez tous les souvenirs, et préparez la suite !"],
    faq: [
      ["Quand annoncer ses fiançailles ?", "Dès que vous le souhaitez, souvent d'abord aux parents et aux proches, puis à tous. La fête de fiançailles a généralement lieu quelques semaines à quelques mois après la demande."],
      ["Qui inviter à une fête de fiançailles ?", "La famille proche et les amis intimes, le plus souvent. Les invités des fiançailles sont en principe aussi invités au mariage."],
      ["Peut-on réutiliser la page pour le mariage ?", "Vous créez un nouvel événement pour le mariage, en quelques minutes, et vous gardez les souvenirs des fiançailles dans le premier."],
      ["Combien ça coûte ?", "Créer vos fiançailles, envoyer le faire-part, diffuser en direct et recevoir les photos est gratuit, sans publicité."],
    ],
  },
  "texte-invitation-anniversaire": {
    label: "Texte d'invitation d'anniversaire",
    title: "Texte invitation anniversaire : 8 exemples à copier — MaFeliza",
    description: "Textes d'invitation d'anniversaire à copier : adulte, enfant, surprise, 30, 40 ou 50 ans, avec humour. Les infos à ne pas oublier et l'invitation en ligne.",
    h1: "Texte d'invitation d'anniversaire : exemples à copier",
    intro: "Trouver la bonne formule pour inviter ses proches n'est pas toujours facile. Voici des exemples de textes d'invitation d'anniversaire pour tous les âges et tous les styles, à copier et à personnaliser, puis à envoyer en un lien avec votre invitation en ligne.",
    image: "/img/demo/anniversaire-bougies.jpg",
    examplesTitle: "8 exemples de textes à copier",
    examples: [
      ["Anniversaire adulte, simple", "Ça se fête ! Je vous invite à célébrer mon anniversaire le samedi 14 mars à partir de 19 h, chez moi, 12 rue des Lilas à Nantes. Apéritif, dîner et musique au programme. Merci de me répondre avant le 7 mars."],
      ["30 ans", "Trente ans, ça ne se rate pas ! Venez fêter ça avec moi le samedi 14 mars à 20 h au Café des Arts. Dress code : vos plus belles tenues des années 90. Réponse souhaitée avant le 7 mars."],
      ["40 ans, avec humour", "Quarante ans : l'âge de la sagesse… ou presque. Pour l'occasion, je vous attends le samedi 14 mars à 19 h 30 à la salle des fêtes de Vertou. Venez avec votre bonne humeur, je m'occupe du reste !"],
      ["50 ans", "Un demi-siècle, ça se célèbre en famille et entre amis. J'ai le plaisir de vous inviter à fêter mes 50 ans le samedi 14 mars à partir de 19 h au Domaine du Lac. Merci de confirmer votre présence avant le 1er mars."],
      ["Anniversaire surprise", "Chut, c'est une surprise ! Julie fête ses 35 ans et nous lui préparons une soirée inoubliable le samedi 14 mars à 19 h, chez Marc. Arrivez avant 19 h 30 et surtout, pas un mot à Julie !"],
      ["Anniversaire d'enfant", "Léo va avoir 7 ans ! Il serait ravi de fêter son anniversaire avec toi le mercredi 18 mars de 14 h à 17 h 30, au parc de jeux Kidzy. Au programme : jeux, gâteau et surprises. Merci de prévenir avant le 13 mars."],
      ["Goûter d'anniversaire", "Viens souffler les bougies avec Emma pour ses 5 ans ! Rendez-vous le samedi 21 mars à 15 h à la maison, pour un goûter, des jeux et un grand gâteau au chocolat. Les parents sont les bienvenus pour un café."],
      ["Pour les proches qui sont loin", "Vous ne pourrez pas être là le 14 mars ? Suivez la soirée en direct depuis la page de mon anniversaire et laissez-moi un petit mot dans le livre d'or : vous serez un peu avec nous !"],
    ],
    blocks: [
      ["📝 Les infos indispensables", "Qui fête quoi, la date, l'heure de début (et de fin pour un anniversaire d'enfant), l'adresse, la date limite de réponse et un moyen de vous joindre."],
      ["🎈 Un ton adapté à l'âge", "Un texte joyeux et simple pour les enfants, plus personnel pour une grande occasion (30, 40 ou 50 ans), et carrément décalé si l'ambiance s'y prête."],
      ["🤫 Spécial surprise", "Pour une fête surprise, précisez l'heure d'arrivée (avant la personne fêtée !) et gardez l'invitation discrète : sur MaFeliza, l'événement peut être privé, protégé par un code."],
      ["📲 L'invitation en ligne", "Collez votre texte dans une invitation MaFeliza : vos invités répondent en un clic, ajoutent la date à leur agenda et partagent leurs photos le jour de la fête."],
    ],
    steps: ["Choisissez un exemple de texte et personnalisez-le.", "Créez l'invitation d'anniversaire sur MaFeliza, avec une photo.", "Envoyez le lien par WhatsApp, SMS ou email.", "Suivez les réponses et partagez les photos de la fête."],
    faq: [
      ["Combien de temps à l'avance envoyer une invitation d'anniversaire ?", "Trois à quatre semaines avant pour un anniversaire d'adulte, deux à trois semaines pour un anniversaire d'enfant, et jusqu'à deux mois pour une grande fête (50 ans, salle louée)."],
      ["Comment indiquer l'heure de fin d'un anniversaire d'enfant ?", "Indiquez simplement la plage horaire (« de 14 h à 17 h 30 ») : les parents savent ainsi quand venir chercher leur enfant."],
      ["Comment inviter sans que la personne fêtée le sache ?", "Envoyez l'invitation à chaque invité sauf à elle, et rappelez le secret dans le texte. Sur MaFeliza, un événement privé n'est accessible qu'avec son code."],
      ["L'invitation d'anniversaire en ligne est-elle gratuite ?", "Oui : créer l'invitation, l'envoyer, recevoir les réponses et partager les photos est gratuit sur MaFeliza, sans publicité."],
    ],
  },
  "texte-faire-part-bapteme": {
    label: "Texte de faire-part de baptême",
    title: "Texte de faire-part de baptême : exemples à copier — MaFeliza",
    description: "Exemples de textes de faire-part de baptême à copier : classique, simple, religieux, avec le parrain et la marraine, baptême civil. Mentions et conseils.",
    h1: "Texte de faire-part de baptême : exemples et conseils",
    intro: "Le baptême est un moment fort à partager avec la famille et les proches. Voici des exemples de textes de faire-part de baptême, religieux ou civil, à copier et à adapter, ainsi que les informations à ne pas oublier.",
    image: "/img/demo/bebe-3.jpg",
    examplesTitle: "6 exemples de textes à copier",
    examples: [
      ["Classique", "Thomas et Claire ont la joie de vous annoncer le baptême de leur fils Gabriel, le dimanche 10 mai 2027 à 11 h en l'église Saint-Martin de Tours. La cérémonie sera suivie d'un déjeuner au Moulin de la Rive. Merci de répondre avant le 20 avril."],
      ["Simple et chaleureux", "Gabriel sera baptisé le dimanche 10 mai à 11 h, en l'église Saint-Martin de Tours ! Nous serions heureux de partager ce moment avec vous, puis autour d'un déjeuner au Moulin de la Rive."],
      ["Avec le parrain et la marraine", "Entouré de sa marraine Julie et de son parrain Antoine, Gabriel recevra le baptême le dimanche 10 mai 2027 à 11 h en l'église Saint-Martin. Ses parents seraient heureux de vous y retrouver, ainsi qu'au déjeuner qui suivra."],
      ["Au nom du bébé", "Coucou, c'est Gabriel ! Je vais être baptisé le dimanche 10 mai à 11 h et j'aimerais beaucoup que tu sois là. Après la cérémonie, on se retrouve tous pour un bon déjeuner au Moulin de la Rive."],
      ["Religieux", "« Laissez venir à moi les petits enfants. » C'est avec une grande joie que nous vous invitons au baptême de notre fille Inès, célébré le dimanche 10 mai 2027 à 10 h 30 en l'église Notre-Dame de Lyon."],
      ["Baptême civil", "Inès aura bientôt un parrain et une marraine ! Nous vous invitons à son baptême civil, célébré le samedi 9 mai 2027 à 11 h à la mairie de Rennes, suivi d'un verre de l'amitié dans le jardin."],
    ],
    blocks: [
      ["📝 Les mentions indispensables", "Le prénom de l'enfant, la date, l'heure et le lieu de la cérémonie, le lieu de la réception, une date limite de réponse et la façon de répondre."],
      ["🕊️ Parrain et marraine", "Les citer sur le faire-part est une belle attention : ils sont souvent les premiers à recevoir la nouvelle, avant les autres invités."],
      ["⛪ Religieux ou civil", "Une citation ou une prière pour un baptême religieux ; un texte plus simple pour un baptême civil, généralement célébré en mairie."],
      ["📲 Faire-part en ligne et souvenirs", "Avec MaFeliza, le faire-part s'envoie en un lien, les proches éloignés suivent la cérémonie en direct, et les photos de tous les invités se retrouvent dans le même album."],
    ],
    steps: ["Choisissez un exemple de texte et adaptez-le.", "Créez le baptême sur MaFeliza et collez votre texte dans le faire-part.", "Envoyez le lien à la famille et aux proches.", "Le jour J : live pour ceux qui sont loin, photos et livre d'or."],
    faq: [
      ["Quand envoyer les faire-part de baptême ?", "Quatre à six semaines avant la cérémonie, pour laisser à chacun le temps de s'organiser, surtout si la famille vient de loin."],
      ["Qui invite au baptême ?", "Les parents, en leur nom ou au nom de l'enfant. Le faire-part peut aussi mentionner le parrain et la marraine."],
      ["Qu'est-ce qu'un baptême civil ?", "Aussi appelé parrainage républicain, c'est une cérémonie non religieuse, généralement célébrée en mairie, au cours de laquelle l'enfant reçoit un parrain et une marraine. Elle n'a pas de valeur juridique."],
      ["Le faire-part de baptême en ligne est-il gratuit ?", "Oui : création, envoi, réponses des invités, live et album photo sont gratuits sur MaFeliza, sans publicité."],
    ],
  },
  "texte-remerciement-mariage": {
    label: "Remerciements de mariage",
    title: "Remerciements de mariage : 8 textes à copier — MaFeliza",
    description: "Textes de remerciement après le mariage à copier : invités, parents, témoins, cadeaux, proches absents. Et les photos de la journée à partager en un lien.",
    h1: "Remerciements de mariage : exemples de textes",
    intro: "Après le mariage vient le temps des remerciements. Voici des exemples de textes pour remercier vos invités, votre famille, vos témoins ou ceux qui n'ont pas pu venir, à envoyer avec les photos de la journée.",
    image: "/img/demo/mariage-porte-2.jpg",
    examplesTitle: "8 exemples de textes à copier",
    examples: [
      ["À tous les invités", "Merci d'avoir été à nos côtés le 12 juin pour le plus beau jour de notre vie. Vos sourires, vos mots et votre bonne humeur ont rendu cette journée inoubliable. Retrouvez toutes les photos de la fête sur notre page !"],
      ["Simple et court", "Merci du fond du cœur d'avoir partagé ce moment avec nous. Nous garderons un souvenir merveilleux de cette journée. Léa & Samuel"],
      ["Pour un cadeau", "Merci pour votre généreuse participation à notre voyage de noces ! Grâce à vous, nous découvrirons bientôt le Japon. Nous penserons à vous en levant notre verre au pied du mont Fuji."],
      ["Aux parents", "Merci, Papa et Maman, pour votre soutien, votre aide précieuse dans les préparatifs et tout l'amour que vous nous avez donné, ce jour-là comme tous les autres. Cette fête n'aurait pas été la même sans vous."],
      ["Aux témoins", "Merci à vous, nos témoins, pour votre présence, vos discours émouvants (et vos surprises !). Vous avez été parfaits, avant, pendant et après le grand jour."],
      ["Aux proches qui n'ont pas pu venir", "Vous nous avez manqué le 12 juin, mais nous avons senti votre présence à travers vos messages pendant le live. Merci ! Le replay et les photos de la journée vous attendent sur notre page."],
      ["Avec humour", "Nous sommes officiellement mariés, reposés (enfin presque) et très reconnaissants ! Merci d'avoir dansé, ri et trinqué avec nous. Promis, la prochaine fête est pour bientôt."],
      ["Avec les photos", "Merci d'avoir fait de notre mariage une journée magique. Pour prolonger le souvenir, nous avons réuni toutes vos photos et vidéos dans un album, avec le film souvenir de la journée : bon visionnage !"],
    ],
    blocks: [
      ["⏱️ Dans les trois mois", "L'usage veut que les remerciements soient envoyés dans les deux à trois mois qui suivent le mariage, idéalement avec une photo de la journée."],
      ["🎁 Un mot pour chaque cadeau", "Pour un cadeau ou une participation à la cagnotte, un message personnalisé fait toujours plaisir : citez le cadeau et ce qu'il représente pour vous."],
      ["📸 Les photos en un lien", "Avec MaFeliza, un seul lien suffit : l'album avec les photos de tous les invités, le replay du live et le film souvenir créé automatiquement."],
      ["💌 Et le livre d'or", "Relisez les messages, vidéos et vocaux laissés par vos proches dans le livre d'or numérique, et téléchargez vos souvenirs pour les garder."],
    ],
    steps: ["Choisissez un texte et personnalisez-le.", "Ajoutez le lien de la page de votre mariage MaFeliza.", "Envoyez vos remerciements par message ou par email.", "Vos proches revivent la journée en photos, en vidéo et en replay."],
    faq: [
      ["Combien de temps après le mariage envoyer les remerciements ?", "Dans les deux à trois mois qui suivent le mariage. Pour les cadeaux, un petit mot rapide dans les semaines qui suivent est très apprécié."],
      ["Faut-il remercier les invités qui n'ont pas pu venir ?", "Oui, surtout s'ils ont envoyé un cadeau ou un message. C'est aussi l'occasion de partager avec eux les photos et le replay de la journée."],
      ["Carte papier ou message en ligne ?", "Les deux se font. Beaucoup de couples envoient une carte aux grands-parents et un message avec le lien de l'album à tous les autres."],
      ["Comment partager les photos du mariage avec tous les invités ?", "Sur MaFeliza, les photos ajoutées par les invités sont réunies dans l'album de votre mariage : un seul lien suffit pour que chacun les retrouve."],
    ],
  },
  "retroplanning-mariage": {
    label: "Rétroplanning de mariage",
    title: "Rétroplanning mariage : la checklist mois par mois — MaFeliza",
    description: "Le rétroplanning de mariage, de 12 mois avant au jour J : lieu, prestataires, save the date, faire-part, réponses des invités, plan de table. Checklist gratuite.",
    h1: "Rétroplanning de mariage : la checklist mois par mois",
    intro: "Organiser un mariage, c'est des dizaines de choses à ne pas oublier. Voici un rétroplanning simple, du premier jour à la fête, pour avancer sereinement et garder du temps pour profiter.",
    image: "/img/demo/mariage-2.jpg",
    examplesTitle: "Le rétroplanning étape par étape",
    examples: [
      ["12 à 10 mois avant", "Fixez le budget et le nombre d'invités, choisissez la date et réservez le lieu de réception. Commencez à chercher le traiteur et le photographe, très demandés en haute saison."],
      ["10 à 8 mois avant", "Réservez le traiteur, le photographe, le DJ ou les musiciens. Envoyez votre save the date pour que vos proches bloquent la date."],
      ["8 à 6 mois avant", "Choisissez votre tenue, vos témoins et le thème de la décoration. Pour le mariage civil, renseignez-vous auprès de la mairie sur le dossier à constituer."],
      ["6 à 4 mois avant", "Préparez la liste de mariage ou la cagnotte, réservez des hébergements pour les invités qui viennent de loin et pensez au transport."],
      ["4 à 3 mois avant", "Envoyez les faire-part avec la date limite de réponse. Déposez le dossier de mariage en mairie si ce n'est pas encore fait."],
      ["2 mois avant", "Relancez les invités qui n'ont pas répondu, faites les derniers essayages et finalisez le menu avec le traiteur."],
      ["1 mois avant", "Confirmez le nombre de couverts, préparez le plan de table et le programme de la journée. Désignez un proche pour filmer la cérémonie en direct pour ceux qui ne pourront pas venir."],
      ["La dernière semaine et le jour J", "Imprimez l'affiche avec le QR code pour les photos des invités, confirmez les horaires avec tous les prestataires… puis profitez : c'est votre jour !"],
    ],
    blocks: [
      ["📋 Tout au même endroit", "Avec MaFeliza, la page de votre mariage réunit le save the date, le faire-part, le programme, l'itinéraire et les réponses des invités."],
      ["✅ Les réponses sans tableur", "Vos invités répondent en ligne, avec le nombre de personnes : la liste est à jour pour le traiteur et le plan de table."],
      ["🔴 Le jour J en direct", "Un proche filme avec son téléphone : ceux qui ne peuvent pas venir suivent la cérémonie en direct et vous envoient leurs messages."],
      ["📸 Après : photos et souvenirs", "Les photos de tous les invités, le livre d'or, le replay et le film souvenir restent sur la page de votre mariage."],
    ],
    steps: ["Créez la page de votre mariage dès que la date est fixée.", "Envoyez le save the date, puis le faire-part.", "Suivez les réponses et préparez le jour J.", "Partagez le live, les photos et les souvenirs."],
    faq: [
      ["Combien de temps faut-il pour organiser un mariage ?", "Idéalement 12 à 18 mois pour un grand mariage en haute saison, surtout pour réserver le lieu et les prestataires. Un mariage plus simple peut s'organiser en 6 mois."],
      ["Quand envoyer les faire-part de mariage ?", "Environ 3 mois avant le mariage, et le save the date 6 à 12 mois avant."],
      ["Quand déposer le dossier de mariage à la mairie ?", "Au plus tard un mois avant la date du mariage, mais de nombreuses mairies demandent de s'y prendre deux à trois mois à l'avance : renseignez-vous auprès de la vôtre."],
      ["Comment gérer les réponses des invités ?", "Avec un faire-part en ligne MaFeliza : chaque invité répond en un clic et la liste se met à jour toute seule, gratuitement."],
    ],
  },
  "livre-d-or-numerique": {
    label: "Livre d'or numérique",
    title: "Livre d'or numérique pour mariage et anniversaire — MaFeliza",
    description: "Un livre d'or en ligne où vos invités laissent messages, photos et vidéos depuis leur téléphone. À garder et télécharger pour toujours.",
    h1: "Le livre d'or numérique que vos invités remplissent depuis leur téléphone",
    intro: "Fini le cahier oublié sur une table : avec un QR code, chaque invité écrit un mot, ajoute une photo ou se filme quelques secondes. Vous gardez tous les souvenirs au même endroit.",
    image: "/img/demo/alliances.jpg",
    blocks: [
      ["✍️ Messages, photos et vidéos", "Un mot doux, une photo de la soirée ou une courte vidéo de 15 secondes : vos invités choisissent comment laisser leur souvenir."],
      ["📷 QR code sur les tables", "Imprimez le QR code de votre événement : les invités scannent et écrivent directement, même ceux qui ne sont pas à l'aise avec la technologie."],
      ["💛 Même à distance", "Les proches qui suivent le live peuvent aussi signer le livre d'or. Personne n'est oublié."],
      ["🎞️ Un film souvenir automatique", "Les photos et les plus beaux messages sont assemblés en un petit film « Revivez l'événement » à partager."],
    ],
    steps: ["Créez votre événement.", "Affichez ou imprimez le QR code.", "Les invités écrivent depuis leur téléphone.", "Relisez, épinglez et téléchargez les souvenirs."],
    faq: [
      ["Les invités doivent-ils installer quelque chose ?", "Non, il suffit de scanner le QR code ou d'ouvrir le lien. Tout se passe dans le navigateur."],
      ["Puis-je modérer les messages ?", "Oui, vous pouvez masquer, épingler ou supprimer n'importe quel message de votre livre d'or."],
      ["Puis-je récupérer les photos ?", "Oui, toutes les photos et vidéos de l'événement se téléchargent en une seule archive."],
      ["Combien ça coûte ?", "Le livre d'or numérique est inclus gratuitement dans chaque événement MaFeliza."],
    ],
  },
  "album-photo-partage": {
    label: "Album photo partagé",
    title: "Album photo partagé pour récupérer les photos des invités — MaFeliza",
    description: "Récupérez toutes les photos et vidéos prises par vos invités dans un seul album partagé, grâce à un QR code. Idéal pour mariage, baptême et anniversaire.",
    h1: "Toutes les photos de vos invités, réunies dans un seul album",
    intro: "Le lendemain d'une fête, les photos sont éparpillées dans des dizaines de téléphones. Avec MaFeliza, chaque invité les ajoute en quelques secondes dans l'album partagé de votre événement.",
    image: "/img/demo/anniversaire.jpg",
    blocks: [
      ["📥 Ajout en un clic", "Les invités scannent le QR code et envoient leurs photos et vidéos sans créer de compte."],
      ["🔒 Privé si vous le voulez", "Votre album n'est visible que par les personnes qui ont le lien et le code de votre événement."],
      ["⬇️ Téléchargement en une fois", "Récupérez toutes les photos en haute qualité dans une seule archive, avec leurs vraies dates."],
      ["📖 Album souvenir", "Créez ensuite un album souvenir à partager à toute la famille."],
    ],
    steps: ["Créez votre événement.", "Partagez le lien ou le QR code.", "Les invités ajoutent leurs photos.", "Téléchargez tout en une archive."],
    faq: [
      ["Y a-t-il une limite de photos ?", "Vos invités peuvent ajouter de nombreuses photos et vidéos ; des limites généreuses évitent seulement les abus."],
      ["La qualité des photos est-elle conservée ?", "Oui, les photos sont gardées en bonne qualité et téléchargeables à tout moment."],
      ["Faut-il un compte pour ajouter des photos ?", "Non, un invité peut ajouter ses photos directement depuis le lien de l'événement."],
      ["Est-ce gratuit ?", "Oui, l'album partagé est inclus gratuitement dans chaque événement."],
    ],
  },
  "bapteme": {
    label: "Baptême",
    title: "Baptême : faire-part en ligne, live et album photo — MaFeliza",
    description: "Organisez le baptême de votre enfant : faire-part numérique, réponses des invités, cérémonie en direct pour la famille éloignée et album photo partagé.",
    h1: "Le baptême de votre enfant, partagé avec toute la famille",
    intro: "Faire-part, réponses des invités, cérémonie en direct pour ceux qui sont loin, photos et livre d'or : tout le baptême au même endroit, simple pour les parents comme pour les grands-parents.",
    image: "/img/demo/bebe.jpg",
    blocks: [
      ["💌 Faire-part de baptême", "Des modèles tendres prêts à personnaliser avec la photo de bébé, à envoyer par WhatsApp ou SMS."],
      ["⛪ Cérémonie en direct", "La famille à l'étranger suit la cérémonie en direct depuis son téléphone, puis reçoit le replay."],
      ["📷 Photos de tous les invités", "Chaque invité ajoute ses photos : vous les récupérez toutes pour l'album de bébé."],
      ["✍️ Mots pour plus tard", "Parrain, marraine, grands-parents laissent un message que votre enfant pourra lire en grandissant."],
    ],
    steps: ["Créez le baptême en 2 minutes.", "Envoyez le faire-part.", "Diffusez la cérémonie en direct.", "Gardez photos et messages pour toujours."],
    faq: [
      ["Peut-on aussi l'utiliser pour une communion ?", "Oui, MaFeliza convient à la communion, à la bar-mitsva et à toutes les fêtes religieuses ou familiales."],
      ["Le live fonctionne-t-il dans une église ?", "Oui, avec une connexion 4G ou 5G correcte sur le téléphone qui filme."],
      ["La famille doit-elle s'inscrire ?", "Non, un simple lien suffit pour regarder et laisser un message."],
      ["Est-ce gratuit ?", "Oui, créer et partager l'événement est gratuit."],
    ],
  },
  "anniversaire": {
    label: "Anniversaire",
    title: "Invitation d'anniversaire en ligne et souvenirs partagés — MaFeliza",
    description: "Créez une invitation d'anniversaire en ligne, suivez les réponses, partagez la fête en direct et récupérez les photos de tous les invités.",
    h1: "Un anniversaire inoubliable, de l'invitation aux souvenirs",
    intro: "Anniversaire surprise, 30 ans, 50 ans ou 80 ans de mamie : invitez, organisez et partagez la fête avec ceux qui comptent, même à distance.",
    image: "/img/demo/anniversaire-bougies.jpg",
    blocks: [
      ["🎉 Invitation en ligne", "Une jolie invitation à envoyer en un clic, avec les réponses des invités en temps réel."],
      ["🎂 Les absents soufflent aussi les bougies", "Diffusez le moment du gâteau en direct pour la famille éloignée."],
      ["💝 Cagnotte et programme", "Ajoutez un lien de cagnotte et le programme de la soirée directement sur la page de l'événement."],
      ["📸 Les photos de tout le monde", "Livre d'or, photos et petit film souvenir à partager après la fête."],
    ],
    steps: ["Créez l'anniversaire.", "Envoyez l'invitation.", "Partagez la fête en direct.", "Revivez-la avec le film souvenir."],
    faq: [
      ["Peut-on organiser un anniversaire surprise ?", "Oui, rendez l'événement privé : seules les personnes qui ont le lien et le code y accèdent."],
      ["Peut-on ajouter une cagnotte ?", "Oui, ajoutez le lien de votre cagnotte, il s'affiche sur la page de l'événement."],
      ["Ça marche pour un anniversaire d'enfant ?", "Oui, de la fête d'enfant aux 90 ans, toutes les fêtes sont possibles."],
      ["Est-ce gratuit ?", "Oui, la création et le partage sont gratuits."],
    ],
  },
  "remise-de-diplome": {
    label: "Remise de diplôme",
    title: "Remise de diplôme en direct pour la famille — MaFeliza",
    description: "Partagez votre remise de diplôme en direct avec la famille qui ne peut pas venir, puis gardez le replay, les photos et les messages de félicitations.",
    h1: "Votre remise de diplôme, vécue par toute la famille",
    intro: "Les places sont limitées et la famille est loin ? Diffusez la cérémonie depuis un téléphone et recevez les félicitations de tous vos proches au même endroit.",
    image: "/img/demo/diplome-lancer.jpg",
    blocks: [
      ["🎓 La cérémonie en direct", "Un proche filme avec son téléphone, la famille regarde en direct depuis n'importe où."],
      ["👏 Félicitations en direct", "Réactions et messages s'affichent pendant le live et restent dans le livre d'or."],
      ["🎬 Replay pour ceux qui travaillaient", "Le replay est envoyé automatiquement à la fin de la cérémonie."],
      ["📷 Photos de la fête", "Les invités ajoutent leurs photos de la cérémonie et de la fête qui suit."],
    ],
    steps: ["Créez l'événement.", "Partagez le lien à la famille.", "Diffusez la cérémonie.", "Gardez replay et félicitations."],
    faq: [
      ["L'école doit-elle être d'accord ?", "Renseignez-vous auprès de l'établissement : certaines cérémonies limitent la diffusion. Un événement privé limite l'accès à vos proches."],
      ["Le replay est-il conservé ?", "Oui, il reste disponible plusieurs jours, plus longtemps avec Premium."],
      ["Faut-il une bonne connexion ?", "Une 4G ou 5G correcte sur le téléphone qui filme suffit."],
      ["Est-ce gratuit ?", "Oui, créer l'événement et diffuser en direct est gratuit."],
    ],
  },
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

// Liens vers toutes les pages (maillage interne : aide Google à les découvrir et à comprendre le site).
export const landingLinks = (except) => Object.entries(LANDINGS).filter(([slug]) => slug !== except)
  .map(([slug, p]) => `<a href="/${slug}">${esc(p.label)}</a>`).join(" · ");

// Badges App Store / Google Play repris de l'accueil (une seule source).
const STORE_BADGES = (() => {
  try { return readFileSync(new URL("../public/index.html", import.meta.url), "utf8").match(/<div class="hx-stores" id="hx-stores">[\s\S]*?<\/div>/)[0].replace('id="hx-stores"', 'id="lp-stores"'); }
  catch { return ""; }
})();
// Emoji du titre d'un bloc (« 💌 Avant : … ») affiché en grand dans la carte.
const splitIcon = (h) => { const m = /^(\S+)\s+(.*)$/u.exec(h); return m && !/[\p{L}\p{N}]/u.test(m[1]) ? [m[1], m[2]] : ["✨", h]; };

export function renderLanding(slug, base) {
  const p = LANDINGS[slug];
  const url = `${base}/${slug}`;
  const img = `${base}${p.image}`;
  return `<!doctype html>
<html lang="fr" data-lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#e8137a">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Quicksand:wght@600;700&display=swap" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="/css/app.css">
  <link rel="icon" href="/img/logo.png" type="image/png">
  <link rel="apple-touch-icon" href="/img/icon-180.png">
  <title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:title" content="${esc(p.title)}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:image" content="${esc(img)}">
  <meta property="og:locale" content="fr_FR">
  <meta name="twitter:card" content="summary_large_image">
  ${ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}
  ${ld({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "MaFeliza", item: `${base}/` },
    { "@type": "ListItem", position: 2, name: p.label, item: url },
  ] })}
  ${ld({ "@context": "https://schema.org", "@type": "WebPage", name: p.title, description: p.description, url, inLanguage: "fr-FR", primaryImageOfPage: img })}
</head>
<body>
  <main class="container home lp" style="max-width:480px">
    <section class="hx" aria-label="MaFeliza">
      <div class="hx-blobs" aria-hidden="true"><i></i><i></i><i></i></div>
      <nav class="hx-nav"><a class="hx-brand" href="/?accueil"><img src="/img/logo.png" alt="" width="30" height="30"><span>MaFel<b>i</b>za</span></a>
        <a class="hx-login" href="/connexion">Se connecter</a></nav>
      ${STORE_BADGES}
      <script>if (window.MaFelizaApple || /MaFeliza|wv\\)/.test(navigator.userAgent)) document.getElementById('lp-stores')?.remove();</script>
      <div class="hx-text">
        <nav class="lp-crumbs"><a href="/?accueil">MaFeliza</a> › <span>${esc(p.label)}</span></nav>
        <h1 class="lp-h1">${esc(p.h1)}</h1>
        <p class="hx-sub">${esc(p.intro)}</p>
      </div>
      <div class="hx-stage">
        <div class="hx-phone" aria-hidden="true">
          <div class="hx-slides">
            <img src="${esc(p.image)}" alt="" fetchpriority="high">
            <img src="/img/home/live-ceremonie.webp" alt="" loading="lazy">
            <img src="/img/home/live-fete.webp" alt="" loading="lazy">
            <img src="/img/home/live-diplome.webp" alt="" loading="lazy">
          </div>
          <div class="hx-ui"><div class="hx-live"><i></i>EN DIRECT</div><div class="hx-viewers">👁 128</div></div>
          <div class="hx-chat">
            <p><b>Mamie Jeanne</b> Magnifiques 💛</p>
            <p><b>Paul · Montréal</b> On vous voit !</p>
            <p><b>Awa</b> Félicitations 🎉</p>
          </div>
          <div class="hx-hearts"><i>❤️</i><i>💖</i><i>🎉</i><i>❤️</i><i>😍</i></div>
        </div>
      </div>
      <div class="hx-text hx-after">
        <p class="hx-trust hx-trust-top"><span>✓ Gratuit</span><span>✓ Sans pub</span><span>✓ 15 langues</span></p>
        <div class="hx-ctas">
          <a href="/edit" class="btn hx-cta">Créer mon événement gratuitement</a>
          <a href="/decouvrir" class="btn hx-cta-2">👀 Voir des événements</a>
        </div>
        <p class="lp-nosignup">Sans inscription pour commencer · votre compte se crée à la fin, en 30 secondes</p>
      </div>
    </section>
    <img class="lp-hero" src="${esc(p.image)}" alt="${esc(p.h1)}" width="1200" height="800" loading="lazy">
    ${p.examples ? `<section class="lp-examples"><h2>${esc(p.examplesTitle || "Exemples")}</h2>
      ${p.examples.map(([h, t]) => `<figure class="lp-ex"><figcaption>${esc(h)}</figcaption><blockquote>${esc(t)}</blockquote></figure>`).join("\n      ")}
    </section>` : ""}
    <section class="lp-cards">
      ${p.blocks.map(([h, t]) => { const [icon, title] = splitIcon(h); return `<article class="lp-card"><span class="lp-ic" aria-hidden="true">${icon}</span><h2>${esc(title)}</h2><p>${esc(t)}</p></article>`; }).join("\n      ")}
    </section>
    <section class="lp-steps"><h2>Comment ça marche ?</h2><ol>${p.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      <a href="/edit" class="btn btn-block">✨ Créer mon événement</a></section>
    <section class="lp-faq"><h2>Questions fréquentes</h2>
      ${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n      ")}
    </section>
    <section class="lp-final">
      <p class="lp-final-ic" aria-hidden="true">💌 🔴 📸</p>
      <h2>Votre prochain grand moment mérite d'être partagé 💛</h2>
      <a href="/edit" class="btn">✨ Commencer, c'est gratuit</a>
    </section>
    <p class="lp-more"><b>Voir aussi :</b> ${landingLinks(slug)}</p>
  </main>
  <a href="/edit" class="btn lp-sticky" id="lp-sticky">✨ Créer mon événement gratuit</a>
  <footer class="site-footer">
    <a href="/?accueil">Accueil</a> · <a href="/decouvrir">Découvrir</a> · <a href="/contact">Contact</a><br>
    <a href="/mentions-legales">Mentions légales</a> · <a href="/cgu">CGU</a> · <a href="/confidentialite">Confidentialité</a> · <a href="#" data-cookies>Gérer les cookies</a>
  </footer>
  <script type="module" src="/js/landing.js"></script>
</body>
</html>`;
}
