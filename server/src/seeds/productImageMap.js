/**
 * Verified, product-specific image mapping for all 500 TrustCart sample products.
 * Every URL in CURATED_IMAGE_POOLS was verified (HTTP 200, image/*) and curated by
 * product type, category, and brand so calculators, pens, shoes, electronics, and clothing
 * display matching product photography rather than generic shared placeholders.
 */

export const CURATED_IMAGE_POOLS = {
  "mobiles:smartphone": [
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1634403665481-74948d815f03?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1483478550801-ceba5fe50e8e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1612442058361-178007e5e498?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1640936343842-268f9d87e764?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1596558450268-9c27524ba856?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1480694313141-fce5e697ee25?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1634403665443-81dc4d75843a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1535303311164-664fc9ec6532?auto=format&fit=crop&w=900&q=80"
  ],
  "laptops:laptop": [
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1629131726692-1accd0c53ce0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1542393545-10f5cde2c810?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1511385348-a52b4a160dc2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=900&q=80"
  ],
  "electronics:smart-tv": [
    "https://images.unsplash.com/photo-1567690187548-f07b1d7bf5a9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1738168259543-d0c58e2b91ed?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1595935736128-db1f0a261263?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1761330439671-a7f20c285c5e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1593784991251-92ded75ea290?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1611755489400-3c53602ab783?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1604011854873-76e939ef5a5e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1631048501813-f9eda5b0b527?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1716765758698-0684b5d186cc?auto=format&fit=crop&w=900&q=80"
  ],
  "electronics:power-bank": [
    "https://images.unsplash.com/photo-1566554738544-d962991c3fee?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Charging_a_smartphone_with_a_USB_power_bank.jpg/960px-Charging_a_smartphone_with_a_USB_power_bank.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Portable_power_bank.jpg/960px-Portable_power_bank.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/USB_power_bank.jpg/960px-USB_power_bank.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Anker_power_bank_and_cable.jpg/960px-Anker_power_bank_and_cable.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/USB-A_and_USB_micro_B_connectors_in_the_power_bank.jpg/960px-USB-A_and_USB_micro_B_connectors_in_the_power_bank.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "electronics:wifi-router": [
    "https://images.unsplash.com/photo-1606904825846-647eb07f5be2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1516044734145-07ca8eef8731?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1681383064412-171e5bee5f6e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1745847768408-b7b83796cae6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1554098415-4052459dc340?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1606420187127-dae7c868fa7a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1612045194743-877419047a35?auto=format&fit=crop&w=900&q=80"
  ],
  "electronics:tablet": [
    "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1561154464-82e9adf32764?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1557825835-70d97c4aa567?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1656275544060-1c0515d192b6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1557825835-3185803dd474?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1571101628768-6bae026844b6?auto=format&fit=crop&w=900&q=80"
  ],
  "electronics:charger": [
    "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1492107376256-4026437926cd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1573868388390-2739872961e6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1499033300314-43c811cff6d5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1639675960002-2f414c58ed79?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1615086169217-83e1c06c9f4f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1770417999831-1c070eb628e6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1607125516845-fa8a14db083a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1770417999483-e5a313b33468?auto=format&fit=crop&w=900&q=80"
  ],
  "electronics:streaming-stick": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Chromecast_dongle.jpg/960px-Chromecast_dongle.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Chromecast-with-Google-TV-snow-color-on-wood-table.jpg/960px-Chromecast-with-Google-TV-snow-color-on-wood-table.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Chromecast-Ultra-from-Stadia-Premiere-Edition-bundle.jpg/960px-Chromecast-Ultra-from-Stadia-Premiere-Edition-bundle.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Stadia-controller-and-Chromecast-Ultra-from-Premiere-Edition.jpg/960px-Stadia-controller-and-Chromecast-Ultra-from-Premiere-Edition.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "audio:earbuds": [
    "https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1606741965326-cb990ae01bb2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1578319439584-104c94d37305?auto=format&fit=crop&w=900&q=80"
  ],
  "audio:headphones": [
    "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1641048930621-ab5d225ae5b0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1585298723682-7115561c51b7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1628116709703-c1c9ad550d36?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1567928513899-997d98489fbd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1520170350707-b2da59970118?auto=format&fit=crop&w=900&q=80"
  ],
  "audio:soundbar": [
    "https://images.unsplash.com/photo-1507878566509-a0dbe19677a5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1604914416956-38b08c516877?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1557376382-e96b6778ffdc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1520860100614-a714deb4805f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1604914417296-7a813352ae9d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1626629710092-1ce42f7b83c7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1614786760379-3e8974ba7321?auto=format&fit=crop&w=900&q=80"
  ],
  "wearables:smartwatch": [
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1660844817855-3ecc7ef21f12?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1624096104992-9b4fa3a279dd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1637160151663-a410315e4e75?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1617043983671-adaadcaa2460?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1551816230-ef5deaed4a26?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1461141346587-763ab02bced9?auto=format&fit=crop&w=900&q=80"
  ],
  "home:air-fryer": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Tabletop_convection_oven.jpg/960px-Tabletop_convection_oven.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Air_fryer_interior.jpg/960px-Air_fryer_interior.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Airfryer.jpg/960px-Airfryer.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "home:blender": [
    "https://images.unsplash.com/photo-1654064754916-e3edeb09c042?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1693875161720-b0c2401c1874?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1693875161668-5c4ae0f2bf20?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1789304140045-da02e20ee089?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1789304140039-8a072a77d343?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1693875161689-7787889a4c21?auto=format&fit=crop&w=900&q=80"
  ],
  "home:kettle": [
    "https://images.unsplash.com/photo-1738520420652-0c47cea3922b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1643114786355-ff9e52736eab?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1738520420636-a1591b84723e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1763616828279-03571d453e63?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1659508145723-84e8665dc4ee?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1596411912876-0714b94a68bd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1596411913085-50b6731f4a29?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1768835224927-af762b2ff048?auto=format&fit=crop&w=900&q=80"
  ],
  "home:cookware": [
    "https://images.unsplash.com/photo-1518291344630-4857135fb581?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1584990347193-6bebebfeaeee?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1604414499020-f9ac575bc5ec?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1580929753603-10519c6e480a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1621494547944-5ddbc84514b2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1737625854730-56e11fcaff17?auto=format&fit=crop&w=900&q=80"
  ],
  "home:air-purifier": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/SKYPLUS_AIR_MULTIPLIER_WITH_HEPA_FILTER.jpg/960px-SKYPLUS_AIR_MULTIPLIER_WITH_HEPA_FILTER.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Luftreiniger_%28Air_Purifier%29%2C_Spannungswandler%2C_Powerbank.jpg/960px-Luftreiniger_%28Air_Purifier%29%2C_Spannungswandler%2C_Powerbank.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Circular_HEPA_air_filter_%26_activated_carbon_filter_%282%29.jpg/960px-Circular_HEPA_air_filter_%26_activated_carbon_filter_%282%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/Circular_HEPA_air_filter_%26_activated_carbon_filter_%281%29.jpg/960px-Circular_HEPA_air_filter_%26_activated_carbon_filter_%281%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "home:cooktop": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Kookplaat_inductie.JPG/960px-Kookplaat_inductie.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Induktionsh%C3%A4ll.JPG/960px-Induktionsh%C3%A4ll.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Induction_Cooktop_Rolling_Boil.jpg/960px-Induction_Cooktop_Rolling_Boil.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Induction_Cooktop_Rolling_Boil_Cropped.jpg/960px-Induction_Cooktop_Rolling_Boil_Cropped.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "home:espresso-machine": [
    "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Espresso_machine_1.jpg/960px-Espresso_machine_1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Krups_Vivo_F880_home_espresso_maker.jpg/960px-Krups_Vivo_F880_home_espresso_maker.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://upload.wikimedia.org/wikipedia/commons/1/14/Espresso_machine_running.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled"
  ],
  "cameras:microphone": [
    "https://images.unsplash.com/photo-1531651008558-ed1740375b39?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1660631228116-b3643559f611?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1588800347304-ec7e6f353327?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1620245446020-879dc5cf2414?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1590602846581-7d3eec520d07?auto=format&fit=crop&w=900&q=80"
  ],
  "cameras:tripod": [
    "https://images.unsplash.com/photo-1634680582783-0b06ca18a449?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1545254000-6c843440c5cd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1594147216879-97803adfb44d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1579971120372-4f8a5d0671e3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1657741164019-98bd2bf3fc45?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1631462016268-8f26549de61f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1587204760600-77d8d18d143e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1526556838038-5d9deb7998bd?auto=format&fit=crop&w=900&q=80"
  ],
  "cameras:gimbal": [
    "https://images.unsplash.com/photo-1534961165765-5c9795af911b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1776174808859-8de06a039794?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/DJI_Ronin_SC_Camera_Gimbal_02.jpg/960px-DJI_Ronin_SC_Camera_Gimbal_02.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/DJI_Ronin_SC_Camera_Gimbal_01.jpg/960px-DJI_Ronin_SC_Camera_Gimbal_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "cameras:action-camera": [
    "https://images.unsplash.com/photo-1543192552-e2b66bd9282d?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/GoPro_Hero_HD_mount.jpg/960px-GoPro_Hero_HD_mount.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://upload.wikimedia.org/wikipedia/commons/6/64/Sidemount_Helmet_with_GoPro_HD_Camera_and_lights.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/GoPro_Hero_4_Black.jpg/960px-GoPro_Hero_4_Black.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "cameras:video-light": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Photographic_studio_setup.jpg/960px-Photographic_studio_setup.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/PhotoSEL_LS21E52_Softbox_Studio_Lighting_Kit.JPG/960px-PhotoSEL_LS21E52_Softbox_Studio_Lighting_Kit.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/PhotoSEL_LS21E52_Softbox_Studio_Lighting_Kit_%282%29.jpg/960px-PhotoSEL_LS21E52_Softbox_Studio_Lighting_Kit_%282%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "cameras:mirrorless": [
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1612017071647-4466ded889b8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1602781975605-a032a4234333?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1619473667776-48cd8e52d380?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1626362729742-d394ea4c6f43?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1617085698366-21efd98b43e5?auto=format&fit=crop&w=900&q=80"
  ],
  "gaming:monitor": [
    "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1587831990711-23ca6441447b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1547658718-1cdaa0852790?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1666771410140-0573b232426e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1575318634028-6a0cfcb60c59?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1495954222046-2c427ecb546d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1570485071395-29b575ea3b4e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1611648694931-1aeda329f9da?auto=format&fit=crop&w=900&q=80"
  ],
  "gaming:keyboard": [
    "https://images.unsplash.com/photo-1547394765-185e1e68f34e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1635987391914-cb84b567e68f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1601445638532-3c6f6c3aa1d6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1632079003110-d694908500da?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1595044426077-d36d9236d54a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1589578228447-e1a4e481c6c8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625130694338-4110ba634e59?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1529236183275-4fdcf2bc987e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1636858507939-acc6b17bda52?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1626958390943-a70309376444?auto=format&fit=crop&w=900&q=80"
  ],
  "gaming:mouse": [
    "https://images.unsplash.com/photo-1605773527852-c546a8584ea3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1629429408209-1f912961dbd8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1760376789492-de70fab19d94?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1551515300-2d3b7bb80920?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1629121291243-7b5e885cce9b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1613141411244-0e4ac259d217?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1660491083562-d91a64d6ea9c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1628832307345-7404b47f1751?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1613141412501-9012977f1969?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1616296425622-4560a2ad83de?auto=format&fit=crop&w=900&q=80"
  ],
  "gaming:desk-mat": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/HP_mouse_and_mousepad_20060803.jpg/960px-HP_mouse_and_mousepad_20060803.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Mouse-Systems-Mousepad-Detail.jpg/960px-Mouse-Systems-Mousepad-Detail.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Mousepad_designed_as_a_carpet.jpg/960px-Mousepad_designed_as_a_carpet.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Workspace_%28Unsplash%29.jpg/960px-Workspace_%28Unsplash%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Picture_of_computer_desk.jpg/960px-Picture_of_computer_desk.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://images.unsplash.com/photo-1644463589256-02679b9c0767?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1700451761309-656bd9439443?auto=format&fit=crop&w=900&q=80"
  ],
  "fashion:kurta": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/A_man_in_traditional_attire%2C_Rishikesh.jpg/960px-A_man_in_traditional_attire%2C_Rishikesh.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/A_portrait_of_an_Indian_Man_in_Traditional_Kurta_Pyjama.jpg/960px-A_portrait_of_an_Indian_Man_in_Traditional_Kurta_Pyjama.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/Pink_women%27s_kurta_%28top%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
    "https://images.unsplash.com/photo-1760287363878-1a09af715b80?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1708534246055-d7b149acb731?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1701365676249-9d7ab5022dec?auto=format&fit=crop&w=900&q=80"
  ],
  "fashion:tunic": [
    "https://images.unsplash.com/photo-1713881587420-113c1c43e28a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1713881676551-b16f22ce4719?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1713881917939-b558c8f50ccd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1713881842156-3d9ef36418cc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1713881649391-a1c8ddaf83cd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1713881604560-085594ed2c3d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1776633733518-d81137214dc9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1774005906344-57048d3f5856?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1790435067498-a3750771bed6?auto=format&fit=crop&w=900&q=80"
  ],
  "fashion:trench": [
    "https://images.unsplash.com/photo-1676716105765-e19fe6a01851?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1617391258031-f8d80b22fb35?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1633821879282-0c4e91f96232?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1592327877233-90b9bfd92e48?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1663343683182-70885ae0a792?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1573545289441-827c028f7a3b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1737508945707-ebdccee97cc5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/flagged/photo-1573483664601-09666c7e59aa?auto=format&fit=crop&w=900&q=80"
  ],
  "fashion:skirt": [
    "https://images.unsplash.com/photo-1762342685668-a76f1a57d7d1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1789110853398-539d78dd63bc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1762343036425-f20316fd98ed?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1762342676177-33b08c2b724e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1762342676887-bf683bb21695?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1762343041573-aa2827852bc9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1783379800024-ee203699d0b0?auto=format&fit=crop&w=900&q=80"
  ],
  "fashion:fleece": [
    "https://images.unsplash.com/photo-1620799140188-3b2a02fd9a77?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1564557287817-3785e38ec1f5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1699275303942-47957eea44b1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1728394604722-c1007e3edf09?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1757495404191-e94ed7e70046?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1571821324176-52ff15e96348?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1592485641225-bdbadeaa601e?auto=format&fit=crop&w=900&q=80"
  ],
  "mens:shirt": [
    "https://images.unsplash.com/photo-1621072156002-e2fccdc0b176?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1642764873654-9eef0467b342?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1602810316693-3667c854239a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1603252110481-7ba873bf42ab?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1627686011747-74adda3d2343?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1602810318660-d2c46b750f88?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1642764873649-5c228ce3fe74?auto=format&fit=crop&w=900&q=80"
  ],
  "mens:chinos": [
    "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1584865288642-42078afe6942?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1601561446301-fecc99036f4b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625178494269-c91109fcc711?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1611261964848-0c4f5a76b445?auto=format&fit=crop&w=900&q=80"
  ],
  "mens:jeans": [
    "https://images.unsplash.com/photo-1631112230741-446762ee05ac?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1645859610425-f0f4177df5f0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1602293589930-45aad59ba3ab?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1637069585336-827b298fe84a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1721637286605-ae9be19d681f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1714143136372-ddaf8b606da7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1671624759834-bcf0d3dd2517?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1713880453396-aa0493e308ec?auto=format&fit=crop&w=900&q=80"
  ],
  "mens:polo": [
    "https://images.unsplash.com/photo-1625910513413-c23b8bb81cba?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1720514496268-44bb31c03815?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625910513399-c9fcba54338c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1714317438040-0e8584215699?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625910513520-bed0389ce32f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1720514496505-d6756368b0b3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625910513394-ea511bed44ca?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1586363129094-d7a38564fae1?auto=format&fit=crop&w=900&q=80"
  ],
  "mens:trousers": [
    "https://images.unsplash.com/photo-1584865288642-42078afe6942?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625178494269-c91109fcc711?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1611261964848-0c4f5a76b445?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80"
  ],
  "shoes:running": [
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1709258228137-19a8c193be39?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1637437757614-6491c8e915b5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1676767720609-c76265fb3074?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1611080027147-a1a0b6e05168?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1555972635-8a10402b49b2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1628394855484-efb64875e508?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1719523677291-a395426c1a87?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1739132268718-53d64165d29a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1778854290517-8c7fc019f49e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1770177132209-e67de0b6dad8?auto=format&fit=crop&w=900&q=80"
  ],
  "shoes:walking": [
    "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1608229751021-ed4bd8677753?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1608379894453-c6b729b05596?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1698108223397-3d222e80d7ea?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625860191460-10a66c7384fb?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1712168332222-c1996322f935?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1689357642277-65228ee23680?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1582213153939-613105f23a1b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1608379743498-ac08f6d022ba?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1622760808027-095ea611f657?auto=format&fit=crop&w=900&q=80"
  ],
  "shoes:trail": [
    "https://images.unsplash.com/photo-1575987116913-e96e7d490b8a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1631287381310-925554130169?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1517519610343-021766b185c1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1698732662028-2443c4acd739?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1600100315760-ac46b65f6fdd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1559506026-181ed433f0b0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1600100315778-850119b19220?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/These_boots_are_made_for_walking_-_Flickr_-_brewbooks.jpg/960px-These_boots_are_made_for_walking_-_Flickr_-_brewbooks.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "shoes:formal": [
    "https://images.unsplash.com/photo-1614253429340-98120bd6d753?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1603191659812-ee978eeeef76?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1641893843833-a006778dc00b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625037676697-295bff156f5a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1549290127-7f758fdadff7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625357165350-bdbcb6d7d524?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1563434649554-58f91d22ec2c?auto=format&fit=crop&w=900&q=80"
  ],
  "beauty:serum": [
    "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1741896135512-084b251887f7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1715750968540-841103c78d47?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1763986668655-413d55a24f6a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1741896136069-f3588d8993b5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1760860991924-237b4160efbd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1764694187667-f28a05a52c0e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1743309026555-97f545a08490?auto=format&fit=crop&w=900&q=80"
  ],
  "beauty:sunscreen": [
    "https://images.unsplash.com/photo-1594055103006-7871176f1a7e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1698906821407-c1b6be1bbd56?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1738721796993-5f42d9315689?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1598662957563-ee4965d4d72c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1721913395444-0cd6856a864c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1698906821280-34072d3ac1be?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1598662972299-5408ddb8a3dc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1689163642429-279f59082ab5?auto=format&fit=crop&w=900&q=80"
  ],
  "beauty:cleanser": [
    "https://images.unsplash.com/photo-1748639320154-6ba118bccc74?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1745141063798-7fa04698ea80?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1597931752949-98c74b5b159f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1638609927252-9982beed7af8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1745138806610-cfbd14b3d18f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1623143445418-40c192fa3d11?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1746227638992-50b1e1e0d96b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1745133035248-044f76c40507?auto=format&fit=crop&w=900&q=80"
  ],
  "beauty:moisturizer": [
    "https://images.unsplash.com/photo-1619451334792-150fd785ee74?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1613803745799-ba6c10aace85?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1629732097571-b042b35aa3ed?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1702312686957-572286d28e11?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1763503834047-ac85c4105c0b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625753783470-ec2ab4efeeec?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1629380108660-bd39c778a721?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1629380108574-40c083555579?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1763503839418-2b45c3d7a3c3?auto=format&fit=crop&w=900&q=80"
  ],
  "beauty:hair-mask": [
    "https://images.unsplash.com/photo-1747098393451-6b985f62a2c2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1704307068094-c2c88c467014?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1686121544103-f1bc403bd6da?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1686121544157-6f178a23d584?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1771535626784-7de36a960c1a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1686121543784-f194e16832dc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1786737554096-4b22c03ad991?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1772037533346-203fc4d2dca0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1786725009844-3daea6bd1fb0?auto=format&fit=crop&w=900&q=80"
  ],
  "acc:backpack": [
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1528921581519-52b9d779df2b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1673505379592-aa9052cc7e65?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1673505705666-3e11a36e5bf8?auto=format&fit=crop&w=900&q=80"
  ],
  "acc:wallet": [
    "https://images.unsplash.com/photo-1579014134953-1580d7f123f3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1624538000860-24716b9050f2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1637169797848-12431f1d355c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1620109176813-e91290f6c795?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1637486069202-b1163268c240?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1614267118647-20c5ffa6a6e4?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1612023395494-1c4050b68647?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1531190260877-c8d11eb5afaf?auto=format&fit=crop&w=900&q=80"
  ],
  "acc:sunglasses": [
    "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1610136649349-0f646f318053?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1566421966482-ad8076104d8e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1548426244-daec2adda8c8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1708799366365-a24608103bed?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/flagged/photo-1577479662097-5e0347cbe923?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1599705709640-9f9eb5964485?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1531380096452-2c5fa9bb9589?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1606196480588-43eaeb825006?auto=format&fit=crop&w=900&q=80"
  ],
  "acc:laptop-sleeve": [
    "https://images.unsplash.com/photo-1611461527944-1a718332613b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1654773215728-4387196bc2a8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1657603546559-c91ebd806127?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1688296524524-9ae7601f0877?auto=format&fit=crop&w=900&q=80"
  ],
  "acc:belt": [
    "https://images.unsplash.com/photo-1664286074176-5206ee5dc878?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1711443982852-b3df5c563448?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1752386223406-b3d94092d790?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1664286074240-d7059e004dff?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Leather_belt_%26_buckle.jpg/960px-Leather_belt_%26_buckle.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Germany_Belt-and-Buckle-01.jpg/960px-Germany_Belt-and-Buckle-01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Germany_Belt-and-Buckle-02.jpg/960px-Germany_Belt-and-Buckle-02.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "sports:yoga-mat": [
    "https://images.unsplash.com/photo-1637157216470-d92cd2edb2e8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1651786039465-d0580bb22ab7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1641913640860-ab4c2bfb2bb0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1763004871583-4183d64096b1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1600881333168-2ef49b341f30?auto=format&fit=crop&w=900&q=80"
  ],
  "sports:dumbbell": [
    "https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1638536532686-d610adfc8e5c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1603077492340-e6e62b2a688b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1623874228601-f4193c7b1818?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1638536534984-0d98ccdb6af5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1734630341082-0fec0e10126c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1597076537061-a6b58163aa45?auto=format&fit=crop&w=900&q=80"
  ],
  "sports:badminton": [
    "https://images.unsplash.com/photo-1708312604109-16c0be9326cd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1721760886982-3c643f05813d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1633313236093-beebdd1a5e80?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1559309106-ed14040fd35d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1775720724581-6e6ba7eb395f?auto=format&fit=crop&w=900&q=80"
  ],
  "sports:water-bottle": [
    "https://images.unsplash.com/photo-1625708458528-802ec79b1ed8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1605714312496-01e90cb509cc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1598410924570-6e37b6c54fe6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1616170919057-5946e5f0c9f6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1539805015143-9f78208ec73f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1605539585404-a846f1193d19?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1745508201242-6495edf95b99?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1605539582747-ce302b9afca2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1706007837232-3b87661717a0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1604404894987-d97fa80a84b4?auto=format&fit=crop&w=900&q=80"
  ],
  "sports:resistance-bands": [
    "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1552226351-1ac7863af926?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1634788700761-b7272cd770e8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1594269807754-7b7926246d65?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1787949072492-562a014f94d5?auto=format&fit=crop&w=900&q=80",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Total_body_resistance_130207-N-FR671-081.jpg/960px-Total_body_resistance_130207-N-FR671-081.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Swimmer_using_resistance_training_during_Covid.jpg/960px-Swimmer_using_resistance_training_during_Covid.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Fitness_bar_with_resistance_tube.jpg/960px-Fitness_bar_with_resistance_tube.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  ],
  "stationery:notebook": [
    "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1591195852468-03a01d1375d6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1483546416237-76fd26bbcdd1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1483546363825-7ebf25fb7513?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1654542645651-5196f4931cd6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1654542645844-590f5b8c146a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1526280760714-f9e8b26f318f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1511871893393-82e9c16b81e3?auto=format&fit=crop&w=900&q=80"
  ],
  "stationery:fountain-pen": [
    "https://images.unsplash.com/photo-1471107340929-a87cd0f5b5f3?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1782829522362-1375968d0e6a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1782829522327-dfeb496b546d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1518674660708-0e2c0473e68e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1531087131490-07836ca4341d?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1782829522313-8dd069a9e8ab?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1473186505569-9c61870c11f9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1782829581845-94a6f74e4e3e?auto=format&fit=crop&w=900&q=80"
  ],
  "stationery:calculator": [
    "https://images.unsplash.com/photo-1648201637025-1c77b9be3013?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1626266061368-46a8f578ddd6?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1709880945165-d2208c6ad2ec?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1668930185267-1f3c19851b5b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1574607383077-47ddc2dc51c4?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1711344397160-b23d5deaa012?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1625225233840-695456021cde?auto=format&fit=crop&w=900&q=80"
  ],
  "stationery:desk-organizer": [
    "https://images.unsplash.com/photo-1751107756601-66fa542b0e3c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1751107756600-fb136501dec7?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1751107756602-dc1f003e50b5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1751107807635-a2ac6035e8dd?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1770816307472-945144576a1f?auto=format&fit=crop&w=900&q=80"
  ],
  "stationery:fineliner": [
    "https://images.unsplash.com/photo-1510936994138-07e06c7c5add?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1649701954369-7f98b14e3bef?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1561117089-3fb7c944887f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1523292643061-ed55f8c45178?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1527597771870-8f1e06ff8d8c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1725953236941-ec8efc71b0fc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1796513388201-a8515e91a872?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1766340757091-24765fec340f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1774878520736-6cacbcce1b7b?auto=format&fit=crop&w=900&q=80"
  ]
};

export const FLAGSHIP_PRODUCT_IMAGES = {
  'sony-wh-1000xm5-anc-headphones': [
    'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=80',
  ],
  'bose-quietcomfort-ultra-headphones': [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80',
  ],
  'soundpulse-pro-x9-anc-earbuds': [
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=900&q=80',
  ],
  'apple-macbook-air-15-m3-16gb-512gb': [
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=900&q=80',
  ],
  'lenovo-thinkpad-x1-carbon-gen-12': [
    'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=900&q=80',
  ],
  'asus-zenbook-14-oled-ryzen7': [
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?auto=format&fit=crop&w=900&q=80',
  ],
  'garmin-forerunner-265-gps-watch': [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=900&q=80',
  ],
  'apple-watch-series-10-46mm': [
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80',
  ],
  'breville-barista-express-impress': [
    CURATED_IMAGE_POOLS['home:espresso-machine'][1],
    CURATED_IMAGE_POOLS['home:espresso-machine'][2] || CURATED_IMAGE_POOLS['home:espresso-machine'][0],
  ],
  'levoit-core-400s-air-purifier': [
    CURATED_IMAGE_POOLS['home:air-purifier'][0],
    CURATED_IMAGE_POOLS['home:air-purifier'][1] || CURATED_IMAGE_POOLS['home:air-purifier'][0],
  ],
  'sony-alpha-a6700-mirrorless-camera': [
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1612017071647-4466ded889b8?auto=format&fit=crop&w=900&q=80',
  ],
  'lg-ultragear-27-oled-240hz-qhd': [
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1587831990711-23ca6441447b?auto=format&fit=crop&w=900&q=80',
  ],
};

function stableHash(input) {
  let hash = 2166136261;
  const str = String(input || '');
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Resolves the exact product archetype bucket using category + product name + brand keywords.
 * Category dispatch avoids cross-category keyword collisions (e.g. "Wooden Monitor Desk Organizer").
 */
export function resolveProductBucket(product = {}) {
  const text = `${product.name || ''} ${product.slug || ''}`.toLowerCase();
  const cat = String(product.categorySlug || '').toLowerCase();

  switch (cat) {
    case 'mobiles':
      return 'mobiles:smartphone';
    case 'laptops':
    case 'laptops-computing':
      return 'laptops:laptop';
    case 'smartwatches-wearables':
      return 'wearables:smartwatch';
    case 'electronics':
      if (text.includes('power bank')) return 'electronics:power-bank';
      if (text.includes('router') || text.includes('mesh') || text.includes('wi-fi')) return 'electronics:wifi-router';
      if (text.includes('tablet')) return 'electronics:tablet';
      if (text.includes('charger') || text.includes('gan')) return 'electronics:charger';
      if (text.includes('streaming stick')) return 'electronics:streaming-stick';
      return 'electronics:smart-tv';
    case 'audio-headphones':
      if (text.includes('earbud') || text.includes('buds') || text.includes('tws') || text.includes('airdopes')) return 'audio:earbuds';
      if (text.includes('soundbar')) return 'audio:soundbar';
      return 'audio:headphones';
    case 'home-kitchen':
      if (text.includes('espresso') || text.includes('barista')) return 'home:espresso-machine';
      if (text.includes('air purifier') || text.includes('hepa')) return 'home:air-purifier';
      if (text.includes('air fryer')) return 'home:air-fryer';
      if (text.includes('mixer') || text.includes('grinder') || text.includes('blender')) return 'home:blender';
      if (text.includes('kettle')) return 'home:kettle';
      if (text.includes('cooktop') || text.includes('induction')) return 'home:cooktop';
      return 'home:cookware';
    case 'cameras-creator':
      if (text.includes('mic')) return 'cameras:microphone';
      if (text.includes('tripod')) return 'cameras:tripod';
      if (text.includes('gimbal') || text.includes('stabilizer')) return 'cameras:gimbal';
      if (text.includes('action camera')) return 'cameras:action-camera';
      if (text.includes('video light') || text.includes('led')) return 'cameras:video-light';
      return 'cameras:mirrorless';
    case 'monitors-gaming':
      if (text.includes('keyboard')) return 'gaming:keyboard';
      if (text.includes('mouse')) return 'gaming:mouse';
      if (text.includes('desk mat')) return 'gaming:desk-mat';
      return 'gaming:monitor';
    case 'fashion':
      if (text.includes('kurta')) return 'fashion:kurta';
      if (text.includes('tunic')) return 'fashion:tunic';
      if (text.includes('trench')) return 'fashion:trench';
      if (text.includes('skirt')) return 'fashion:skirt';
      return 'fashion:fleece';
    case 'mens-clothing':
      if (text.includes('polo')) return 'mens:polo';
      if (text.includes('chinos')) return 'mens:chinos';
      if (text.includes('jeans') || text.includes('denim')) return 'mens:jeans';
      if (text.includes('trouser') || text.includes('formal')) return 'mens:trousers';
      return 'mens:shirt';
    case 'shoes':
      if (text.includes('trail')) return 'shoes:trail';
      if (text.includes('formal') || text.includes('derby') || text.includes('leather')) return 'shoes:formal';
      if (text.includes('running')) return 'shoes:running';
      return 'shoes:walking';
    case 'beauty':
      if (text.includes('sunscreen') || text.includes('spf')) return 'beauty:sunscreen';
      if (text.includes('cleanser')) return 'beauty:cleanser';
      if (text.includes('moisturizer')) return 'beauty:moisturizer';
      if (text.includes('hair mask') || text.includes('keratin')) return 'beauty:hair-mask';
      return 'beauty:serum';
    case 'accessories':
      if (text.includes('laptop sleeve') || text.includes('sleeve')) return 'acc:laptop-sleeve';
      if (text.includes('backpack')) return 'acc:backpack';
      if (text.includes('wallet')) return 'acc:wallet';
      if (text.includes('sunglass')) return 'acc:sunglasses';
      return 'acc:belt';
    case 'sports-fitness':
      if (text.includes('yoga mat')) return 'sports:yoga-mat';
      if (text.includes('dumbbell')) return 'sports:dumbbell';
      if (text.includes('badminton') || text.includes('racquet')) return 'sports:badminton';
      if (text.includes('sipper') || text.includes('bottle')) return 'sports:water-bottle';
      return 'sports:resistance-bands';
    case 'books-stationery':
      if (text.includes('fountain pen')) return 'stationery:fountain-pen';
      if (text.includes('calculator')) return 'stationery:calculator';
      if (text.includes('desk organizer') || text.includes('organizer')) return 'stationery:desk-organizer';
      if (text.includes('fineliner')) return 'stationery:fineliner';
      return 'stationery:notebook';
    default:
      break;
  }

  // Fallback keyword resolution if categorySlug is absent
  if (text.includes('calculator')) return 'stationery:calculator';
  if (text.includes('fountain pen')) return 'stationery:fountain-pen';
  if (text.includes('fineliner')) return 'stationery:fineliner';
  if (text.includes('desk organizer')) return 'stationery:desk-organizer';
  if (text.includes('journal') || text.includes('notebook')) return 'stationery:notebook';
  if (text.includes('laptop sleeve')) return 'acc:laptop-sleeve';
  if (text.includes('backpack')) return 'acc:backpack';
  if (text.includes('smartphone') || text.includes('galaxy') || text.includes('iphone')) return 'mobiles:smartphone';
  if (text.includes('laptop')) return 'laptops:laptop';
  return 'electronics:smart-tv';
}

/**
 * Returns deterministic, product-specific [primaryUrl, fallbackUrl] images for any TrustCart sample product.
 */
export function resolveProductImages(product = {}) {
  const slug = String(product.slug || '').trim().toLowerCase();
  if (slug && FLAGSHIP_PRODUCT_IMAGES[slug]) {
    return [...FLAGSHIP_PRODUCT_IMAGES[slug]];
  }

  const bucket = resolveProductBucket(product);
  const pool = CURATED_IMAGE_POOLS[bucket] || CURATED_IMAGE_POOLS['electronics:smart-tv'];
  if (pool.length === 1) {
    return [pool[0]];
  }

  const key = `${slug || product.name || ''}|${product.brand || ''}|${bucket}`;
  const primaryIdx = stableHash(key) % pool.length;
  const fallbackIdx = (primaryIdx + 1) % pool.length;
  return [pool[primaryIdx], pool[fallbackIdx]];
}
