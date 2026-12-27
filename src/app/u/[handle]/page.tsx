"use client";

import React, { use, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpCircle,
  Camera,
  Copy,
  Crop,
  ExternalLink,
  Flame,
  Globe,
  ImagePlus,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import {
  buildInstagramProfileUrl,
  buildXProfileUrl,
} from "@/lib/security";
import { PRO_CATEGORY_META, ProProfile, ROLE_LABEL_MAP } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  ProfileImage,
  ReportButton,
  UserAvatar,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { TeamCard } from "@/components/TeamCard";
import { ImageLightbox } from "@/components/ImageLightbox";
import { EditProProfileModal } from "@/components/EditProProfileModal";
import { EditProfileModal } from "@/components/EditProfileModal";
import { ImageCropperModal } from "@/components/ImageCropperModal";
import { IMAGE_ACCEPT, readCropFile } from "@/lib/media-limits";
import { Modal } from "@/components/Modal";
import { profileAccess } from "./profile-access";

const PRESET_SAMPLES = [
  { label: "오페라 스튜디오", url: "/images/gallery-opera.jpg" },
  { label: "루프탑 스냅", url: "/images/gallery-rooftop.jpg" },
  { label: "메이크업 작업", url: "/images/pro-makeup.jpg" },
  { label: "가발 세팅", url: "/images/pro-wig.jpg" },
];

export default function UserHandleProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = use(params);
  const cleanHandle = handle.replace(/^@/, "");
  const { authUserId } = useCosMeet();
  return <ProfileView key={`${cleanHandle}:${authUserId ?? "guest"}`} cleanHandle={cleanHandle} />;
}

function ProfileView({ cleanHandle }: { cleanHandle: string }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const {
    backendMode,
    isHydrating,
    isLoggedIn,
    unavailable,
    retrySnapshot,
    currentUser,
    getUserByHandle,
    linkXIdentity,
    teamPosts,
    proProfiles,
    bumpUserPromo,
    updateUserVisibility,
    updateUserAvatar,
    updateUserCover,
    addUserPortfolioPhoto,
    updateUserPortfolioPhoto,
    pinUserPortfolioPhoto,
    removeUserPortfolioPhoto,
    openApplicationModal,
    showToast,
  } = useCosMeet();

  const [activeTab, setActiveTab] = useState<"portfolio" | "about" | "activity">(
    "portfolio"
  );
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [editingPro, setEditingPro] = useState<ProProfile | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<{
    id: string;
    title: string;
    genre: string;
    caption: string;
  } | null>(null);
  const [cropSession, setCropSession] = useState<{
    src: string;
    target: "avatar" | "cover" | "portfolio";
  } | null>(null);

  // Upload portfolio modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const draftId = useRef<string | null>(null);
  const [photoTitle, setPhotoTitle] = useState("");
  const [photoGenre, setPhotoGenre] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(
    backendMode === "demo" ? "/images/gallery-opera.jpg" : ""
  );

  const access = profileAccess(getUserByHandle(cleanHandle), {
    backendMode, isHydrating, isLoggedIn, unavailable, currentUser,
  });

  if (access.status === "loading") {
    return (
      <div role="status" className="max-w-4xl mx-auto cm-panel p-12 text-center text-sm text-[var(--sub)]">
        프로필 정보를 불러오는 중입니다...
      </div>
    );
  }

  if (access.status === "retry") {
    return (
      <div className="cm-panel p-12 text-center">
        <p role="alert">프로필을 불러오지 못했어요.</p>
        <button type="button" onClick={retrySnapshot} className="mt-4 text-sm font-semibold text-[var(--accent)]">
          다시 시도
        </button>
      </div>
    );
  }

  if (access.status === "login") {
    return (
      <MembersOnlyLockCard
        label="회원 전용 프로필은 로그인 후 확인할 수 있어요."
        description="로그인 후에도 보이지 않으면 프로필 주소를 확인해 주세요."
      />
    );
  }

  if (access.status === "missing") {
    return (
      <div className="cm-panel p-12 text-center">
        <p className="font-bold text-base">
          @{cleanHandle} 사용자를 찾을 수 없습니다.
        </p>
        <Link
          href="/promo"
          className="inline-block mt-4 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-sm font-semibold"
        >
          코스친소 목록 보기
        </Link>
      </div>
    );
  }

  const { profileUser, isMe, extrasAvailable, canEditDetails } = access;

  const userTeams = teamPosts.filter(
    (t) => t.authorHandle === profileUser.handle
  );
  const userPros = proProfiles.filter(
    (p) => p.userHandle === profileUser.handle &&
      (isMe || (!p.paused && (isLoggedIn || p.visibility !== "members_only")))
  );

  const portfolioPhotos = profileUser.showcasePhotos.filter((p) => p.imageUrl);

  const coverUrl =
    profileUser.coverUrl ||
    userPros.find((p) => p.coverImage)?.coverImage ||
    portfolioPhotos[0]?.imageUrl ||
    "/images/gallery-rooftop.jpg";

  const xProfileUrl = buildXProfileUrl(profileUser.xHandle);
  const instaProfileUrl = buildInstagramProfileUrl(profileUser.instaHandle);

  const openFileForCrop = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "avatar" | "cover" | "portfolio"
  ) => {
    readCropFile(e.currentTarget, (src) => setCropSession({ src, target }), showToast);
  };

  const savePhoto = async (write: () => Promise<boolean>) => {
    if (photoSaving) return false;
    setPhotoSaving(true);
    try {
      return await write();
    } catch {
      showToast("사진 변경 사항을 저장하지 못했어요. 다시 시도해 주세요.");
      return false;
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoTitle.trim() || !photoPreviewUrl) {
      showToast("사진과 제목을 모두 입력해 주세요.");
      return;
    }
    // Reuse the same id on a retry when a response was lost after the database write.
    const id = draftId.current ??= crypto.randomUUID?.() ?? `sp-${Date.now()}`;
    const saved = await savePhoto(() => addUserPortfolioPhoto(profileUser.handle, {
      id,
      title: photoTitle.trim(),
      genre: photoGenre.trim() || "포트폴리오",
      caption: photoCaption.trim(),
      imageUrl: photoPreviewUrl,
    }));
    if (!saved) return;
    draftId.current = null;
    setUploadOpen(false);
    setPhotoTitle("");
    setPhotoGenre("");
    setPhotoCaption("");
    setPhotoPreviewUrl(backendMode === "demo" ? "/images/gallery-opera.jpg" : "");
    setActiveTab("portfolio");
  };

  const handleEditPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto || !editingPhoto.title.trim()) return;
    const saved = await savePhoto(() => updateUserPortfolioPhoto(profileUser.handle, editingPhoto.id, {
      title: editingPhoto.title.trim(),
      genre: editingPhoto.genre.trim() || "포트폴리오",
      caption: editingPhoto.caption.trim(),
    }));
    if (saved) setEditingPhoto(null);
  };

  const handleCopyProfileLink = async () => {
    const url = `${window.location.origin}/@${profileUser.handle}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`고유 프로필 링크(${url})가 복사되었습니다.`);
    } catch {
      showToast(`/@${profileUser.handle}`);
    }
  };

  const tempPercent = Math.min(
    100,
    Math.max(15, ((profileUser.mannerTemp - 30) / 20) * 100)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Editorial Profile Header */}
      <section className="profile-intro cm-panel overflow-hidden">
        <div className="relative h-40 sm:h-48 bg-[var(--quiet)]">
          <ProfileImage
            src={coverUrl}
            alt={`${profileUser.nickname} 커버`}
            className="w-full h-full object-cover object-center"
            fallback={<div className="h-full bg-gradient-to-tr from-[var(--wash)] to-[var(--quiet)]" />}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          {isMe && (
            <>
              <input
                ref={coverInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={(e) => openFileForCrop(e, "cover")}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white text-xs font-semibold backdrop-blur-xs transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                커버 변경
              </button>
            </>
          )}
        </div>

        <div className="p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="-mt-12 relative z-10 rounded-full p-1 bg-[var(--surface)] shrink-0">
                <UserAvatar
                  nickname={profileUser.nickname}
                  avatarUrl={profileUser.avatarUrl}
                  size="lg"
                />
                {isMe && (
                  <>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept={IMAGE_ACCEPT}
                      onChange={(e) => openFileForCrop(e, "avatar")}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      title="프로필 사진 변경"
                      aria-label="프로필 사진 변경"
                      className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white flex items-center justify-center ring-2 ring-[var(--surface)] transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold text-[var(--ink)]">
                    {profileUser.nickname}
                  </h1>
                  <span className="text-sm text-[var(--muted)]">
                    @{profileUser.handle}
                  </span>
                  {profileUser.xVerified ? (
                    <XVerifiedBadge handle={profileUser.xHandle} />
                  ) : isMe ? (
                    <button
                      type="button"
                      onClick={() =>
                        void linkXIdentity(`/@${profileUser.handle}`)
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--line-strong)] hover:border-[var(--ink)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sub)] hover:text-[var(--ink)] transition-colors"
                      title="X 계정을 연동해 공식 X 인증 뱃지를 받습니다"
                    >
                      <Link2 className="w-3 h-3" />
                      X 인증 연동
                    </button>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap text-[13.5px] text-[var(--sub)]">
                  <span className="font-semibold text-[var(--accent)]">
                    {profileUser.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ")}
                  </span>
                  <span>·</span>
                  <span>
                    {profileUser.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                    {profileUser.region}
                  </span>
                </div>
              </div>
            </div>

            <div className="profile-actions flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyProfileLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                링크 복사
              </button>

              {isMe ? (
                <>
                  <button
                    type="button"
                    disabled={!canEditDetails}
                    onClick={() => setEditProfileOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors disabled:opacity-50"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[var(--accent)]" />
                    프로필 수정
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateUserVisibility(
                        profileUser.handle,
                        profileUser.visibility === "public"
                          ? "members_only"
                          : "public"
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                  >
                    {profileUser.visibility === "public" ? (
                      <>
                        <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
                        전체 공개
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-[var(--sub)]" />
                        회원만 공개
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => bumpUserPromo(profileUser.handle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    상단 끌올
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    openApplicationModal({
                      contextType: "promo",
                      contextTitle: `[프로필 문의] @${profileUser.handle}`,
                      contextLink: `/@${profileUser.handle}`,
                      partnerHandle: profileUser.handle,
                      presetRoleOrOption: "코스친소 교류 / 작업·팀코 문의",
                      openChatUrl: profileUser.openChatUrl,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  1:1 채팅
                </button>
              )}
            </div>
          </div>

          {profileUser.bio ? (
            <p className="mt-4 text-[14.5px] text-[var(--ink)] leading-relaxed whitespace-pre-line">
              {profileUser.bio}
            </p>
          ) : canEditDetails ? (
            <button
              type="button"
              onClick={() => setEditProfileOpen(true)}
              className="mt-4 text-xs text-[var(--muted)] hover:text-[var(--accent)] underline"
            >
              + 한 줄 소개를 추가해 보세요
            </button>
          ) : null}

          <div className="mt-4 pt-4 border-t border-[var(--line)] flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-wrap text-xs font-medium text-[var(--sub)]">
              {profileUser.xHandle &&
                (xProfileUrl ? (
                  <a
                    href={xProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--quiet)] hover:bg-[var(--wash)] hover:text-[var(--accent)] transition-colors"
                  >
                    <span>𝕏 {profileUser.xHandle}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-[var(--quiet)]">
                    𝕏 {profileUser.xHandle}
                  </span>
                ))}
              {profileUser.instaHandle &&
                (instaProfileUrl ? (
                  <a
                    href={instaProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--quiet)] hover:bg-[var(--wash)] hover:text-[var(--accent)] transition-colors"
                  >
                    <span>Instagram {profileUser.instaHandle}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-[var(--quiet)]">
                    Instagram {profileUser.instaHandle}
                  </span>
                ))}
              {profileUser.openChatUrl && (
                <a
                  href={profileUser.openChatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--quiet)] hover:bg-[var(--wash)] hover:text-[var(--accent)] transition-colors"
                >
                  오픈채팅 <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {!isMe && (
              <ReportButton
                targetType="user"
                targetId={profileUser.id}
                targetHandle={profileUser.handle}
                targetLabel={`@${profileUser.handle}`}
              />
            )}
          </div>
        </div>

        {/* Profile Sub-Navigation Tabs (X / Postype Style) */}
        <div className="profile-tabs px-6 border-t border-[var(--line)] flex items-center gap-6 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab("portfolio")}
            className={`py-3.5 text-sm font-semibold border-b-2 transition-colors shrink-0 ${
              activeTab === "portfolio"
                ? "border-[var(--ink)] text-[var(--ink)] font-bold"
                : "border-transparent text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            포트폴리오<span className="hidden sm:inline"> · 사진</span>{" "}
            <span className="tnum text-xs text-[var(--muted)] ml-1">
              {portfolioPhotos.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("about")}
            className={`py-3.5 text-sm font-semibold border-b-2 transition-colors shrink-0 ${
              activeTab === "about"
                ? "border-[var(--ink)] text-[var(--ink)] font-bold"
                : "border-transparent text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            <span className="hidden sm:inline">성향표 · 매너온도</span><span className="sm:hidden">성향·매너</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`py-3.5 text-sm font-semibold border-b-2 transition-colors shrink-0 ${
              activeTab === "activity"
                ? "border-[var(--ink)] text-[var(--ink)] font-bold"
                : "border-transparent text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            <span className="hidden sm:inline">모집 팀코 · 작업자 프로필</span><span className="sm:hidden">모집·작업</span>{" "}
            <span className="tnum text-xs text-[var(--muted)] ml-1">
              {userTeams.length + userPros.length}
            </span>
          </button>
        </div>
      </section>

      {!extrasAvailable && (
        <div role="alert" className="cm-panel p-5 text-center text-sm">
          성향표와 포트폴리오를 불러오지 못했어요.{" "}
          <button type="button" onClick={retrySnapshot} className="font-semibold text-[var(--accent)]">
            다시 시도
          </button>
        </div>
      )}

      {/* TAB 1: Portrait-Friendly Masonry Portfolio Gallery */}
      {activeTab === "portfolio" && extrasAvailable && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base text-[var(--ink)]">
                포트폴리오 · 작업물 갤러리
              </h2>
              <p className="text-xs text-[var(--sub)] mt-0.5">
                세로 전신컷도 원본 비율 그대로 감상할 수 있습니다. 클릭하면 전체 화면으로 열립니다.
              </p>
            </div>

            {isMe && (
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold shrink-0 transition-colors"
              >
                <ImagePlus className="w-4 h-4" />
                작업물 · 사진 올리기
              </button>
            )}
          </div>

          {portfolioPhotos.length === 0 ? (
            <div className="cm-panel p-12 text-center space-y-3">
              <p className="text-sm text-[var(--sub)]">
                아직 등록된 작업물이나 코스프레 사진이 없습니다.
              </p>
              {isMe && (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-xs font-semibold"
                >
                  첫 포트폴리오 사진 올리기
                </button>
              )}
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
              {portfolioPhotos.map((photo, idx) => (
                <figure
                  key={photo.id || idx}
                  className="cm-panel overflow-hidden group break-inside-avoid mb-4 flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="relative bg-[var(--quiet)] overflow-hidden text-left w-full block"
                  >
                    <ProfileImage
                      src={photo.imageUrl}
                      loading="lazy" decoding="async"
                      alt={photo.title}
                      fallback={<span className="block py-12 text-center text-xs text-[var(--sub)]">사진을 불러오지 못했어요.</span>}
                      className="w-full h-auto max-h-[560px] object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    {idx === 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold backdrop-blur-xs">
                        대표 사진
                      </span>
                    )}
                  </button>
                  <figcaption className="p-3.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-[var(--accent)]">
                        {photo.genre}
                      </span>
                      <p className="font-bold text-sm text-[var(--ink)] mt-0.5 line-clamp-1">
                        {photo.title}
                      </p>
                      {photo.caption && (
                        <p className="text-xs text-[var(--sub)] mt-0.5 line-clamp-2">
                          {photo.caption}
                        </p>
                      )}
                    </div>
                    {isMe && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {idx > 0 && photo.id && (
                          <button
                            type="button"
                            disabled={photoSaving}
                            onClick={() => savePhoto(() => pinUserPortfolioPhoto(profileUser.handle, photo.id!))}
                            title="대표 사진으로 맨 앞에 고정"
                            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-amber-500"
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {photo.id && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPhoto({
                                id: photo.id!,
                                title: photo.title,
                                genre: photo.genre,
                                caption: photo.caption || "",
                              })
                            }
                            title="정보 수정"
                            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={photoSaving}
                          onClick={() => savePhoto(() => removeUserPortfolioPhoto(profileUser.handle, idx))}
                          title="삭제"
                          className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--accent)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Tendency & Manner Temp */}
      {activeTab === "about" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="cm-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-bold text-[var(--ink)] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[var(--accent)]" />
                매너온도
              </span>
              <MannerTempPill temp={profileUser.mannerTemp} />
            </div>

            <div>
              <div className="tnum flex justify-between text-xs text-[var(--muted)] mb-1.5">
                <span>기본 36.5°C</span>
                <span className="font-semibold text-[var(--ink)]">
                  현재 {profileUser.mannerTemp.toFixed(1)}°C
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--quiet)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${tempPercent}%` }}
                />
              </div>
            </div>

            <div className="divide-y divide-[var(--line)]">
              {profileUser.mannerBadges.length === 0 ? (
                <p className="py-2 text-xs text-[var(--muted)]">
                  아직 받은 매너 키워드 후기가 없습니다.
                </p>
              ) : (
                profileUser.mannerBadges.map((b) => (
                  <div
                    key={b.label}
                    className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between text-[13.5px]"
                  >
                    <span className="text-[var(--ink)]">{b.label}</span>
                    <span className="tnum font-bold text-[var(--accent)]">
                      {b.count}회
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {extrasAvailable && <div className="cm-panel p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[var(--ink)]">
                코스친소 성향표
              </h2>
              {isMe && (
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  수정
                </button>
              )}
            </div>
            <p className="text-sm font-semibold text-[var(--ink)] leading-snug">
              {profileUser.tendency.headline || "등록된 헤드라인이 없습니다."}
            </p>

            <dl className="pt-2 border-t border-[var(--line)] text-[13.5px] space-y-2.5">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">추구 스타일</dt>
                <dd className="font-semibold text-[var(--ink)]">
                  {profileUser.roles.includes("spectator") ? "관람 위주" : profileUser.tendency.playStyle}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--muted)] mb-1.5">주력 장르</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {profileUser.mainGenres.map((g) => (
                    <span
                      key={g}
                      className="px-2.5 py-0.5 rounded-md bg-[var(--quiet)] text-xs font-medium text-[var(--ink)]"
                    >
                      {g}
                    </span>
                  ))}
                </dd>
              </div>
              {profileUser.tendency.socialTags.length > 0 && (
                <div>
                  <dt className="text-[var(--muted)] mb-1.5">교류 태그</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {profileUser.tendency.socialTags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-[var(--wash)] text-xs font-medium text-[var(--accent)]"
                      >
                        #{t}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              <div className="pt-2 border-t border-[var(--line)]">
                <dt className="text-[var(--muted)] mb-1">참고 · 주의 안내</dt>
                <dd className="text-[var(--sub)] leading-relaxed whitespace-pre-line">
                  {profileUser.tendency.avoidNotes || "별도 안내 사항이 없습니다."}
                </dd>
              </div>
            </dl>
          </div>}
        </section>
      )}

      {/* TAB 3: Hosted Teams & Pro Profiles */}
      {activeTab === "activity" && (
        <div className="space-y-6">
          {userPros.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-bold text-base text-[var(--ink)]">
                작업자 프로필
              </h2>
              {userPros.map((pro) => {
                const meta = PRO_CATEGORY_META[pro.category];
                return (
                  <div
                    key={pro.id}
                    className="cm-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[var(--line-strong)] transition-colors"
                  >
                    <Link
                      href={`/pro/${pro.category}#${pro.id}`}
                      className="min-w-0 flex-1"
                    >
                      <span className="text-xs font-bold text-[var(--accent)]">
                        {meta.shortLabel} · {pro.shopName || profileUser.nickname}
                      </span>
                      <h3 className="font-bold text-[15px] text-[var(--ink)] mt-1 truncate">
                        {pro.title}
                      </h3>
                      <p className="text-xs text-[var(--sub)] font-medium mt-1">
                        {pro.paused ? "휴식 중 · 본인만 볼 수 있어요" : pro.availableDatesLabel}
                      </p>
                    </Link>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="tnum font-extrabold text-[15px] text-[var(--ink)]">
                        {pro.basePriceLabel}
                      </span>
                      {isMe && (
                        <button
                          type="button"
                          onClick={() => setEditingPro(pro)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[var(--accent)]" />
                          일정 · 단가 수정
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {userTeams.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-bold text-base text-[var(--ink)]">
                모집 중인 팀코
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {userTeams.map((post) => (
                  <TeamCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          )}

          {userPros.length === 0 && userTeams.length === 0 && (
            <div className="cm-panel p-10 text-center text-sm text-[var(--sub)]">
              현재 진행 중인 팀코나 작업자 프로필이 없습니다.
            </div>
          )}
        </div>
      )}

      {/* Upload Portfolio Photo Modal */}
      {canEditDetails && uploadOpen && (
        <Modal label="프로필 포트폴리오 사진 올리기"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
          onClose={() => { if (!photoSaving) setUploadOpen(false); }}
        >
          <div
            className="w-full max-w-lg max-h-[91dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 sm:p-7 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--ink)]">
                프로필 포트폴리오 · 사진 올리기
              </h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="사진 올리기 닫기"
                disabled={photoSaving}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} aria-busy={photoSaving}>
              <fieldset disabled={photoSaving} className="min-w-0 mt-5 space-y-4">
              {/* Natural-ratio Preview + Local File Picker */}
              <div>
                <div className="relative min-h-[200px] max-h-[340px] rounded-xl overflow-hidden bg-[var(--quiet)] border border-[var(--line)] flex items-center justify-center">
                  {photoPreviewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreviewUrl}
                        alt="미리보기"
                        className="max-h-[340px] w-auto max-w-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCropSession({
                            src: photoPreviewUrl,
                            target: "portfolio",
                          })
                        }
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black/85 text-white text-xs font-semibold backdrop-blur-xs transition-colors"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        비율 · 영역 조정
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center gap-2 py-10 px-6 text-center text-sm text-[var(--sub)] hover:text-[var(--ink)]"
                    >
                      <ImagePlus className="w-8 h-8 text-[var(--accent)]" />
                      <span className="font-semibold">
                        내 기기에서 코스프레 · 작업물 사진 선택
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        세로 전신샷도 원본 비율 그대로 올릴 수 있어요 (최대 5MB)
                      </span>
                    </button>
                  )}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={(e) => openFileForCrop(e, "portfolio")}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[var(--accent)]" />
                    {photoPreviewUrl ? "다른 사진 선택" : "사진 선택"}
                  </button>
                  {backendMode === "demo" && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {PRESET_SAMPLES.map((s) => (
                        <button
                          key={s.url}
                          type="button"
                          onClick={() => setPhotoPreviewUrl(s.url)}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                            photoPreviewUrl === s.url
                              ? "border-[var(--accent)] bg-[var(--wash)] text-[var(--accent)]"
                              : "border-[var(--line)] text-[var(--sub)]"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                    작업물 / 사진 제목 *
                  </label>
                  <input
                    type="text"
                    required
                    value={photoTitle}
                    onChange={(e) => setPhotoTitle(e.target.value)}
                    placeholder="예: 푸리나 오페라 스튜디오 선행컷"
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                    작품명 / 분야 태그
                  </label>
                  <input
                    type="text"
                    value={photoGenre}
                    onChange={(e) => setPhotoGenre(e.target.value)}
                    placeholder="예: 원신, 메이크업, 가발 세팅"
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                  설명 · 크레딧 (선택)
                </label>
                <input
                  type="text"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="예: Photo by @lumen_snap · 홍대 자연광 스튜디오"
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={!photoPreviewUrl || !photoTitle.trim()}
                  className="px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-sm font-semibold"
                >
                  {photoSaving ? "저장 중…" : "포트폴리오에 올리기"}
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </Modal>
      )}

      {/* Edit Portfolio Photo Metadata Modal */}
      {canEditDetails && editingPhoto && (
        <Modal label="포트폴리오 정보 수정"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClose={() => { if (!photoSaving) setEditingPhoto(null); }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[var(--ink)]">
                포트폴리오 정보 수정
              </h3>
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                aria-label="포트폴리오 정보 수정 닫기"
                disabled={photoSaving}
                className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditPhotoSubmit} aria-busy={photoSaving}>
              <fieldset disabled={photoSaving} className="min-w-0 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                  제목 *
                </label>
                <input
                  type="text"
                  required
                  value={editingPhoto.title}
                  onChange={(e) =>
                    setEditingPhoto({ ...editingPhoto, title: e.target.value })
                  }
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                  작품명 / 분야
                </label>
                <input
                  type="text"
                  value={editingPhoto.genre}
                  onChange={(e) =>
                    setEditingPhoto({ ...editingPhoto, genre: e.target.value })
                  }
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                  설명 · 크레딧
                </label>
                <input
                  type="text"
                  value={editingPhoto.caption}
                  onChange={(e) =>
                    setEditingPhoto({
                      ...editingPhoto,
                      caption: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--line-strong)] text-xs font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold"
                >
                  {photoSaving ? "저장 중…" : "저장"}
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </Modal>
      )}

      {/* Fullscreen Lightbox Viewer */}
      {lightboxIdx !== null && (
        <ImageLightbox
          items={portfolioPhotos.map((p) => ({
            imageUrl: p.imageUrl!,
            title: p.title,
            genre: p.genre,
            caption: p.caption,
          }))}
          index={lightboxIdx}
          onChangeIndex={setLightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}

      {canEditDetails && editProfileOpen && (
        <EditProfileModal
          user={profileUser}
          onClose={() => setEditProfileOpen(false)}
        />
      )}

      {isMe && editingPro && (
        <EditProProfileModal
          profile={editingPro}
          onClose={() => setEditingPro(null)}
        />
      )}

      {isMe && cropSession && (cropSession.target !== "portfolio" || extrasAvailable) && (
        <ImageCropperModal
          imageSrc={cropSession.src}
          shape={cropSession.target === "avatar" ? "circle" : "rect"}
          aspect={
            cropSession.target === "avatar"
              ? 1
              : cropSession.target === "cover"
              ? 16 / 5
              : 3 / 4
          }
          allowAspectChoice={cropSession.target === "portfolio"}
          defaultPreset="original"
          title={
            cropSession.target === "avatar"
              ? "프로필 사진 영역 조정"
              : cropSession.target === "cover"
              ? "프로필 커버 배너 영역 조정"
              : "포트폴리오 사진 비율 · 영역 조정"
          }
          busy={photoSaving}
          onCancel={() => setCropSession(null)}
          onConfirm={async (croppedUrl) => {
            if (cropSession.target === "avatar") {
              if (!await savePhoto(() => updateUserAvatar(profileUser.handle, croppedUrl))) return;
            } else if (cropSession.target === "cover") {
              if (!await savePhoto(() => updateUserCover(profileUser.handle, croppedUrl))) return;
            } else {
              setPhotoPreviewUrl(croppedUrl);
            }
            setCropSession(null);
          }}
        />
      )}
    </div>
  );
}
