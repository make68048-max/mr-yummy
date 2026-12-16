"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Lang = "ar" | "fr" | "en";

const STORAGE_KEY = "mr_yummy_lang_v1";

export const DICTIONARY = {
  ar: {
    brandSubtitle: "Fresh & Tasty • وجبات سريعة وكافيه",
    batnaTag: "باتنة",
    openNow: "مفتوح",
    openForOrders: "مفتوح للطلبات",
    closed: "مغلق",
    trackOrder: "تتبع طلبك",
    trackOrderShort: "تتبع الطلب",
    admin: "الإدارة",
    cart: "السلة",
    followersStat: "4.9 • +253K متابع",
    deliveryTime: "20–35 دقيقة توصيل",
    ourBranchesBtn: "فروعنا في باتنة",
    browseMenuCta: "تصفح المنيو واطلب الآن",
    allMenu: "كل القائمة",
    all: "الكل",
    promotionsTitle: "العروض والتخفيضات",
    orderNow: "اطلب الآن",
    discountPercent: "خصم",
    startingFrom: "ابتداءً من",
    specialOffer: "عرض خاص",
    activeCouponsTitle: "كوبونات التخفيض الفعالة",
    copyAndApply: "نسخ وتطبيق",
    copied: "تم النسخ!",
    bestSellersTitle: "الأكثر طلباً في باتنة",
    offerTag: "عرض",
    fullMenuTitle: "قائمة الطعام الكاملة",
    fullMenuSub: "اضغط على أي وجبة لاختيار الحجم والإضافات",
    searchPlaceholder: "ابحث عن برغر، بيتزا، طاكوس...",
    noResults: "لا توجد أصناف مطابقة لبحثك.",
    outOfStock: "نفد مؤقتاً",
    menuPostersTitle: "بطاقات المنيو الرسمية (Highlights)",
    menuPostersSub: "اضغط على أي بطاقة لعرض منيو الأسعار الأصلي بالحجم الكامل",
    branchesTitle: "فروع Mr. Yummy في باتنة",
    branchesSub: "نستقبلكم يومياً في فرعينا بطريق بسكرة — أو اطلب عبر المنصة",
    openOnMap: "الموقع على الخريطة",
    viewCart: "عرض السلة",
    currency: "دج",
    addedToCart: "تمت الإضافة إلى السلة",
    couponAppliedToast: "تم نسخ وتطبيق الكوبون",
    chooseSize: "اختر الحجم / النوع",
    optionalAddons: "إضافات وصوصات اختيارية",
    kitchenNotes: "ملاحظات للمطبخ (اختياري)",
    kitchenNotesPlaceholder: "مثال: بدون بصل، صلصة يمي إضافية...",
    addToCartBtn: "أضف إلى السلة",
    yourCart: "سلة طلباتك",
    selectedItems: "أصناف مختارة",
    emptyCartTitle: "السلة فارغة حالياً",
    emptyCartSub: "اختر وجباتك المفضلة من قائمة Mr. Yummy لتبدأ الطلب.",
    haveCoupon: "هل لديك كوبون تخفيض؟",
    couponPlaceholder: "مثال: YUMMY10 أو STUDENT15",
    apply: "تطبيق",
    remove: "إزالة",
    couponAppliedPrefix: "تم تطبيق",
    chooseBranch: "اختر الفرع",
    orderMethod: "طريقة الطلب",
    delivery: "توصيل",
    pickup: "استلام بالفرع",
    dineIn: "داخل الصالة",
    deliveryZone: "منطقة التوصيل (باتنة)",
    detailedAddress: "العنوان التفصيلي",
    addressPlaceholder: "الحي، العمارة، المعلم القريب...",
    tableNumber: "رقم الطاولة (إن وجد)",
    tablePlaceholder: "مثال: طاولة 5",
    fullName: "الاسم الكامل",
    yourName: "اسمك",
    phoneNumber: "رقم الهاتف",
    extraNotes: "ملاحظات إضافية (اختياري)",
    extraNotesPlaceholder: "اتصل بي عند الوصول، دفع عند الاستلام...",
    subtotal: "المجموع الفرعي",
    couponDiscount: "خصم الكوبون",
    deliveryFee: "رسوم التوصيل",
    free: "مجاني",
    totalCod: "الإجمالي (الدفع عند الاستلام)",
    confirmOrder: "تأكيد وإرسال الطلب",
    submittingOrder: "جاري تأكيد الطلب...",
    minutesShort: "د",
    // Track page
    backToMenu: "العودة إلى قائمة Mr. Yummy",
    trackHeading: "تتبع طلبك مباشرة",
    trackSub: "أدخل رمز التتبع الذي حصلت عليه بعد إتمام الطلب",
    showOrderStatus: "عرض حالة الطلب",
    sampleCode: "مثال تجريبي:",
    refresh: "تحديث",
    loadingOrder: "جاري تحميل تفاصيل الطلب...",
    searchAnotherCode: "البحث برمز آخر",
    trackingCodeLabel: "رمز تتبع الطلب",
    orderCancelledTitle: "تم إلغاء هذا الطلب",
    orderCancelledSub: "للاستفسار يرجى الاتصال بالفرع المختص.",
    stepPending: "تم استلام الطلب",
    stepPreparing: "قيد التحضير",
    stepReady: "جاهز / في الطريق",
    stepCompleted: "تم التسليم",
    customerLabel: "الزبون:",
    phoneLabel: "الهاتف:",
    zoneLabel: "المنطقة:",
    addressLabel: "العنوان:",
    notesLabel: "ملاحظات:",
    orderDetails: "تفاصيل الطلب",
    totalLabel: "الإجمالي",
    // Admin
    adminTitle: "لوحة إدارة Mr. Yummy Batna",
    adminSubtitle: "إدارة المنتجات، الطلبات، العروض، الكوبونات، وواجهة الموقع",
    welcome: "مرحباً،",
    previewSite: "معاينة الموقع",
    logout: "خروج",
    tabOrders: "الطلبات",
    tabProducts: "المنتجات والتصنيفات",
    tabPromotions: "العروض والتخفيضات",
    tabCoupons: "كوبونات التخفيض",
    tabAppearance: "واجهة المنصة والبنرات",
    tabBranches: "الفروع والتوصيل",
    kpiTotalSales: "إجمالي المبيعات",
    kpiActiveOrders: "طلبات نشطة / جديدة",
    kpiVisibleProducts: "المنتجات المعروضة",
    kpiActiveCoupons: "كوبونات فعالة",
    loginTitle: "لوحة تحكم Mr. Yummy",
    usernameLabel: "اسم المستخدم",
    passwordLabel: "كلمة المرور",
    loginBtn: "دخول إلى لوحة الإدارة",
    verifying: "جاري التحقق...",
    backToStorefront: "العودة لواجهة الزبائن",
    defaultCreds: "بيانات الدخول الافتراضية:",
  },
  fr: {
    brandSubtitle: "Fresh & Tasty • Fast Food & Café",
    batnaTag: "Batna",
    openNow: "Ouvert",
    openForOrders: "Ouvert aux commandes",
    closed: "Fermé",
    trackOrder: "Suivre ma commande",
    trackOrderShort: "Suivi",
    admin: "Admin",
    cart: "Panier",
    followersStat: "4.9 • 253K+ abonnés",
    deliveryTime: "20–35 min livraison",
    ourBranchesBtn: "Nos branches à Batna",
    browseMenuCta: "Voir le menu & commander",
    allMenu: "Tout le menu",
    all: "Tout",
    promotionsTitle: "Offres & Promotions",
    orderNow: "Commander",
    discountPercent: "Réduction",
    startingFrom: "À partir de",
    specialOffer: "Offre spéciale",
    activeCouponsTitle: "Codes promo actifs",
    copyAndApply: "Copier & appliquer",
    copied: "Copié !",
    bestSellersTitle: "Les plus demandés à Batna",
    offerTag: "Promo",
    fullMenuTitle: "Menu complet",
    fullMenuSub: "Cliquez sur un plat pour choisir la taille et les suppléments",
    searchPlaceholder: "Rechercher burger, pizza, tacos...",
    noResults: "Aucun produit ne correspond à votre recherche.",
    outOfStock: "Épuisé",
    menuPostersTitle: "Cartes du menu officiel (Highlights)",
    menuPostersSub: "Cliquez sur une carte pour l'afficher en taille réelle",
    branchesTitle: "Nos restaurants à Batna",
    branchesSub:
      "Ouverts tous les jours Route de Biskra — ou commandez en ligne",
    openOnMap: "Voir sur Maps",
    viewCart: "Voir le panier",
    currency: "DA",
    addedToCart: "Ajouté au panier",
    couponAppliedToast: "Code promo copié et prêt",
    chooseSize: "Choisir la taille / formule",
    optionalAddons: "Suppléments & sauces au choix",
    kitchenNotes: "Notes pour la cuisine (optionnel)",
    kitchenNotesPlaceholder: "Ex: sans oignon, sauce Yummy en plus...",
    addToCartBtn: "Ajouter au panier",
    yourCart: "Votre panier",
    selectedItems: "articles sélectionnés",
    emptyCartTitle: "Votre panier est vide",
    emptyCartSub:
      "Ajoutez vos plats préférés Mr. Yummy pour passer commande.",
    haveCoupon: "Vous avez un code promo ?",
    couponPlaceholder: "Ex: YUMMY10 ou STUDENT15",
    apply: "Appliquer",
    remove: "Retirer",
    couponAppliedPrefix: "Appliqué",
    chooseBranch: "Choisir le restaurant",
    orderMethod: "Type de commande",
    delivery: "Livraison",
    pickup: "À emporter",
    dineIn: "Sur place",
    deliveryZone: "Zone de livraison (Batna)",
    detailedAddress: "Adresse détaillée",
    addressPlaceholder: "Quartier, bâtiment, point de repère...",
    tableNumber: "Numéro de table (optionnel)",
    tablePlaceholder: "Ex: Table 5",
    fullName: "Nom complet",
    yourName: "Votre nom",
    phoneNumber: "Téléphone",
    extraNotes: "Instructions supplémentaires (optionnel)",
    extraNotesPlaceholder: "Appelez-moi à l'arrivée, paiement à la livraison...",
    subtotal: "Sous-total",
    couponDiscount: "Réduction coupon",
    deliveryFee: "Frais de livraison",
    free: "Gratuit",
    totalCod: "Total (Paiement à la livraison)",
    confirmOrder: "Confirmer la commande",
    submittingOrder: "Envoi en cours...",
    minutesShort: "min",
    backToMenu: "Retour au menu Mr. Yummy",
    trackHeading: "Suivre votre commande en direct",
    trackSub: "Entrez le code de suivi reçu après votre commande",
    showOrderStatus: "Voir le statut",
    sampleCode: "Exemple de test :",
    refresh: "Actualiser",
    loadingOrder: "Chargement de la commande...",
    searchAnotherCode: "Chercher un autre code",
    trackingCodeLabel: "Code de suivi",
    orderCancelledTitle: "Commande annulée",
    orderCancelledSub: "Pour plus d'informations, contactez le restaurant.",
    stepPending: "Commande reçue",
    stepPreparing: "En préparation",
    stepReady: "Prête / En route",
    stepCompleted: "Livrée",
    customerLabel: "Client :",
    phoneLabel: "Téléphone :",
    zoneLabel: "Zone :",
    addressLabel: "Adresse :",
    notesLabel: "Notes :",
    orderDetails: "Détails de la commande",
    totalLabel: "Total",
    adminTitle: "Administration Mr. Yummy Batna",
    adminSubtitle:
      "Gérez les produits, commandes, promotions, coupons et l'apparence",
    welcome: "Bonjour,",
    previewSite: "Voir le site",
    logout: "Déconnexion",
    tabOrders: "Commandes",
    tabProducts: "Produits & Catégories",
    tabPromotions: "Promotions",
    tabCoupons: "Coupons",
    tabAppearance: "Apparence & Bannières",
    tabBranches: "Branches & Livraison",
    kpiTotalSales: "Chiffre d'affaires",
    kpiActiveOrders: "Commandes actives",
    kpiVisibleProducts: "Produits affichés",
    kpiActiveCoupons: "Coupons actifs",
    loginTitle: "Console Admin Mr. Yummy",
    usernameLabel: "Nom d'utilisateur",
    passwordLabel: "Mot de passe",
    loginBtn: "Accéder au tableau de bord",
    verifying: "Vérification...",
    backToStorefront: "Retour à la boutique",
    defaultCreds: "Identifiants par défaut :",
  },
  en: {
    brandSubtitle: "Fresh & Tasty • Fast Food & Café",
    batnaTag: "Batna",
    openNow: "Open",
    openForOrders: "Open for orders",
    closed: "Closed",
    trackOrder: "Track Order",
    trackOrderShort: "Track",
    admin: "Admin",
    cart: "Cart",
    followersStat: "4.9 • 253K+ followers",
    deliveryTime: "20–35 min delivery",
    ourBranchesBtn: "Our Batna Branches",
    browseMenuCta: "Explore Menu & Order",
    allMenu: "Full Menu",
    all: "All",
    promotionsTitle: "Deals & Promotions",
    orderNow: "Order Now",
    discountPercent: "Save",
    startingFrom: "From",
    specialOffer: "Special Deal",
    activeCouponsTitle: "Active Promo Coupons",
    copyAndApply: "Copy & Apply",
    copied: "Copied!",
    bestSellersTitle: "Most Popular in Batna",
    offerTag: "Deal",
    fullMenuTitle: "Complete Menu",
    fullMenuSub: "Tap any meal to customize size & add-ons",
    searchPlaceholder: "Search burgers, pizza, tacos...",
    noResults: "No items match your search.",
    outOfStock: "Sold Out",
    menuPostersTitle: "Official Menu Posters (Highlights)",
    menuPostersSub: "Tap any poster to zoom into the full price list",
    branchesTitle: "Mr. Yummy Branches in Batna",
    branchesSub:
      "Visit us daily on Route de Biskra — or order online for fast delivery",
    openOnMap: "Open in Maps",
    viewCart: "View Cart",
    currency: "DZD",
    addedToCart: "Added to cart",
    couponAppliedToast: "Coupon copied & ready",
    chooseSize: "Choose Size / Option",
    optionalAddons: "Optional Add-ons & Sauces",
    kitchenNotes: "Kitchen Notes (optional)",
    kitchenNotesPlaceholder: "e.g. no onions, extra Yummy sauce...",
    addToCartBtn: "Add to Cart",
    yourCart: "Your Order Cart",
    selectedItems: "selected items",
    emptyCartTitle: "Your cart is empty",
    emptyCartSub: "Add your favorite Mr. Yummy meals to start ordering.",
    haveCoupon: "Have a promo coupon?",
    couponPlaceholder: "e.g. YUMMY10 or STUDENT15",
    apply: "Apply",
    remove: "Remove",
    couponAppliedPrefix: "Applied",
    chooseBranch: "Select Branch",
    orderMethod: "Order Type",
    delivery: "Delivery",
    pickup: "Pickup",
    dineIn: "Dine-in",
    deliveryZone: "Delivery Area (Batna)",
    detailedAddress: "Delivery Address",
    addressPlaceholder: "Neighborhood, building, landmark...",
    tableNumber: "Table Number (optional)",
    tablePlaceholder: "e.g. Table 5",
    fullName: "Full Name",
    yourName: "Your name",
    phoneNumber: "Phone Number",
    extraNotes: "Additional Notes (optional)",
    extraNotesPlaceholder: "Call on arrival, cash on delivery...",
    subtotal: "Subtotal",
    couponDiscount: "Coupon Discount",
    deliveryFee: "Delivery Fee",
    free: "Free",
    totalCod: "Total (Cash on Delivery)",
    confirmOrder: "Place Order",
    submittingOrder: "Submitting order...",
    minutesShort: "min",
    backToMenu: "Back to Mr. Yummy Menu",
    trackHeading: "Track Your Order Live",
    trackSub: "Enter the tracking code received after placing your order",
    showOrderStatus: "Track Status",
    sampleCode: "Try sample:",
    refresh: "Refresh",
    loadingOrder: "Loading order details...",
    searchAnotherCode: "Track another code",
    trackingCodeLabel: "Order Tracking Code",
    orderCancelledTitle: "This order was cancelled",
    orderCancelledSub: "Please contact the branch for more details.",
    stepPending: "Order Received",
    stepPreparing: "Preparing",
    stepReady: "Ready / On the Way",
    stepCompleted: "Delivered",
    customerLabel: "Customer:",
    phoneLabel: "Phone:",
    zoneLabel: "Zone:",
    addressLabel: "Address:",
    notesLabel: "Notes:",
    orderDetails: "Order Summary",
    totalLabel: "Total",
    adminTitle: "Mr. Yummy Batna Admin",
    adminSubtitle:
      "Manage products, live orders, promotions, coupons & storefront",
    welcome: "Welcome,",
    previewSite: "Preview Store",
    logout: "Logout",
    tabOrders: "Orders",
    tabProducts: "Products & Categories",
    tabPromotions: "Promotions",
    tabCoupons: "Coupons",
    tabAppearance: "Storefront & Banners",
    tabBranches: "Branches & Delivery",
    kpiTotalSales: "Total Revenue",
    kpiActiveOrders: "Active Orders",
    kpiVisibleProducts: "Visible Products",
    kpiActiveCoupons: "Active Coupons",
    loginTitle: "Mr. Yummy Admin Portal",
    usernameLabel: "Username",
    passwordLabel: "Password",
    loginBtn: "Sign In to Dashboard",
    verifying: "Signing in...",
    backToStorefront: "Back to Storefront",
    defaultCreds: "Default credentials:",
  },
} as const;

export type TranslationKeys = keyof typeof DICTIONARY.ar;

interface LanguageContextValue {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (lang: Lang) => void;
  t: (key: TranslationKeys) => string;
  pickText: (ar: string, fr?: string | null) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Lang | null;
      if (saved === "ar" || saved === "fr" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const dir: "rtl" | "ltr" = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: TranslationKeys) => DICTIONARY[lang][key] || DICTIONARY.ar[key],
    [lang]
  );

  const pickText = useCallback(
    (ar: string, fr?: string | null) => {
      if (lang === "ar") return ar;
      return fr && fr.trim() ? fr : ar;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, dir, setLang, t, pickText }),
    [lang, dir, setLang, t, pickText]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useTranslation must be used within LanguageProvider");
  }
  return ctx;
}
