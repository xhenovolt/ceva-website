-- CreateTable
CREATE TABLE "Visit" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "returning" BOOLEAN NOT NULL DEFAULT false,
    "robot" TEXT,
    "source" TEXT,
    "device" TEXT,
    "country" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitKey" (
    "day" TEXT NOT NULL,
    "key" TEXT NOT NULL,

    CONSTRAINT "VisitKey_pkey" PRIMARY KEY ("day")
);

-- CreateIndex
CREATE INDEX "Visit_day_idx" ON "Visit"("day");

-- CreateIndex
CREATE INDEX "Visit_visitor_createdAt_idx" ON "Visit"("visitor", "createdAt");
