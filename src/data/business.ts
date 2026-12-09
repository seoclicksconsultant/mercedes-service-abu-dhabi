// Facts for Mercedes Star Forge, a branch of Al Zaabi Group (workshop: Al Zaabi Autocare). Source: the client's "Complete Business Information" table,
// plus email, social links, package lists and Google reviews from https://alzaabiautocare.com/.

export const BIZ = {
  name: 'Mercedes Star Forge',
  operator: 'Al Zaabi Autocare', // the workshop's name on Google Maps and in the legal pages
  group: 'Al Zaabi Group', // Mercedes Star Forge is a branch of the group, not of Mercedes-Benz
  phone: '+971 50 669 7282', tel: '+971506697282', wa: '971506697282',
  email: 'info@alzaabiautocare.com',
  // Where the estimate form posts (an SMTP mail script or form service). Empty: the form opens the visitor's email app instead.
  formEndpoint: '',
  address: 'Plot No. 69, Musaffah M-37, Abu Dhabi, UAE',
  map: 'https://maps.app.goo.gl/QqEfLQktM1J99gPd9',
  mapEmbed: 'https://www.google.com/maps?cid=6782850450725898956&output=embed',
  writeReview: 'https://search.google.com/local/writereview?placeid=ChIJfbZ7CPVBXj4RzIodQIyGIV4',
  rating: '4.5', reviews: '1,070',
  social: [
    ['Instagram', 'https://www.instagram.com/alzaabiautocare/'],
    ['Facebook', 'https://www.facebook.com/alzaabiautocare/'],
    ['YouTube', 'https://www.youtube.com/@alzaabiautocare'],
    ['TikTok', 'https://www.tiktok.com/@alzaabiautocare'],
  ],
};

export const AREAS = ['Abu Dhabi', 'Rabdan', 'Musaffah', 'Al Wathbah', 'Yas Island', 'Khalifa City', 'Al Reem Island', 'Shakhbout City', 'Madinat Al Riyad', 'Mohamed Bin Zayed City', 'Saadiyat Island'];

export const PAYMENTS = ['Visa', 'Mastercard', 'American Express', 'China UnionPay', 'Diners Club', 'Discover', 'JCB', 'Debit cards', 'Credit cards', 'NFC mobile payments'];

export const ACCESS = ['Wheelchair-accessible car park', 'Wheelchair-accessible entrance', 'Wheelchair-accessible seating', 'Wheelchair-accessible toilet'];

// Unedited Google reviews as shown on alzaabiautocare.com
export const REVIEWS: [string, string, string][] = [
  ['I fixed my Mercedes car, Mr. Simon he is really was cooperative with us, special thanks to him', 'Mohd khaled Alawneh', 'Mercedes owner'],
  ['They provided a thorough diagnosis, explained everything clearly, and the repairs were done to the highest standard. Friendly, honest and transparent about costs, no hidden fees, no unnecessary upselling.', 'Mahmad Karbwtli', ''],
  ['Amazing and professional staff. Very accurate and punctual. Faisal takes his time to explain what the car needs and what is important to do now. Highly recommended.', 'Tala Alhalaseh', ''],
  ['Went for the minor service. Mr vishnu was very helpful.', 'Gopi Nath', ''],
  ['The service was good. Customer care good. Vishnu was very supportive', 'Althaf Thajudeen', ''],
  ['Great management, excellent service, and a professional team. Alzaabi Auto Care truly cares about its customers. Highly recommended.', 'samanta kumara', ''],
];

