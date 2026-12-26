//! Shared records used by use cases and HTTP adapters. No SQLx types live here.

mod catalog;
mod customers;
mod home;
mod identity;
mod marketers;
mod media;
mod notifications;
mod orders;
mod rate;
mod settings;

pub use catalog::{CategoryInput, CategoryRow, ProductInput, ProductRow};
pub use customers::{
    CustomerDto, MerchantApplicationDto, MerchantApplicationRow, MerchantApplicationState,
    NewApplication, PhoneTier,
};
pub use home::{
    ActiveInput, BannerDto, BannerRow, BannerWrite, HomePayloadDto, HomeSectionsDto, LocalizedDto,
    ReorderInput,
};
pub use identity::{AdminUserResponse, UserRow};
pub use marketers::{
    CodeInfo, CodeLookup, ConvertMarketer, DefaultsDto, MarketerAdminDetail, MarketerAdminOrder,
    MarketerAdminRow, MarketerMe, MarketerOrder, MarketerRates, MarketerStats, PayoutDetails,
    PayoutMethod,
};
pub use media::{MediaListResponse, MediaRow, NewMedia, QuotaDto, UploadResponse};
pub use notifications::{
    ActivityDto, ActivityQuery, CreateActivityRequest, NotificationDto, NotificationListDto,
    NotificationSummaryDto, ReadRequest,
};
pub use orders::{MarketerCode, MarketerShop, NewOrder, OrderDto, OrderLineDto, ProductPick};
pub use rate::{RateDto, RateRow};
pub use settings::{BrandingDto, BrandingInput};
